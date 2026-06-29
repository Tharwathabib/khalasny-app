import pytest
from django.urls import reverse

from accounts.models import User
from marketplace.models import Booking, TaskerProfile
from payments.models import LedgerEntry

# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture
def customer(db):
    return User.objects.create_user(
        phone="01011111111", password="Pass1234!", name="Customer",
        role="customer", is_phone_verified=True,
    )


@pytest.fixture
def tasker(db):
    user = User.objects.create_user(
        phone="01022222222", password="Pass1234!", name="Tasker",
        role="tasker", is_phone_verified=True,
    )
    TaskerProfile.objects.create(
        user=user, trade="plumbing", price_min=100, price_max=500,
        verified=True, area="Cairo",
    )
    return user


@pytest.fixture
def confirmed_online_booking(db, customer, tasker):
    return Booking.objects.create(
        customer=customer, tasker=tasker,
        trade="plumbing", description="Fix pipe", address="Cairo",
        payment_method=Booking.PaymentMethod.ONLINE,
        status=Booking.Status.CONFIRMED,
        quoted_price=300,
    )


@pytest.fixture
def completed_cash_booking(db, customer, tasker):
    return Booking.objects.create(
        customer=customer, tasker=tasker,
        trade="plumbing", description="Fix pipe", address="Cairo",
        payment_method=Booking.PaymentMethod.CASH,
        status=Booking.Status.COMPLETED,
        quoted_price=300,
    )


def auth_client(client, user):
    from rest_framework_simplejwt.tokens import RefreshToken
    token = str(RefreshToken.for_user(user).access_token)
    client.defaults["HTTP_AUTHORIZATION"] = f"Bearer {token}"
    return client


# ── Initiate payment ──────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_initiate_payment_returns_checkout_token(client, customer, confirmed_online_booking):
    auth_client(client, customer)
    resp = client.post(
        reverse("payment-initiate", args=[confirmed_online_booking.pk])
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "checkout_token" in data
    assert "fake_token" in data["checkout_token"]

    confirmed_online_booking.refresh_from_db()
    assert confirmed_online_booking.payment_status == Booking.PaymentStatus.PENDING
    assert confirmed_online_booking.paymob_order_id != ""


@pytest.mark.django_db
def test_initiate_payment_cash_booking_rejected(client, customer, tasker, db):
    booking = Booking.objects.create(
        customer=customer, tasker=tasker, trade="plumbing",
        description="job", address="Cairo",
        payment_method=Booking.PaymentMethod.CASH,
        status=Booking.Status.CONFIRMED, quoted_price=300,
    )
    auth_client(client, customer)
    resp = client.post(reverse("payment-initiate", args=[booking.pk]))
    assert resp.status_code == 400


@pytest.mark.django_db
def test_initiate_payment_unconfirmed_booking_rejected(client, customer, tasker, db):
    booking = Booking.objects.create(
        customer=customer, tasker=tasker, trade="plumbing",
        description="job", address="Cairo",
        payment_method=Booking.PaymentMethod.ONLINE,
        status=Booking.Status.REQUESTED, quoted_price=300,
    )
    auth_client(client, customer)
    resp = client.post(reverse("payment-initiate", args=[booking.pk]))
    assert resp.status_code == 400


# ── Webhook ───────────────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_webhook_marks_booking_paid_and_records_commission(client, confirmed_online_booking):
    # First initiate to set paymob_order_id
    auth_client(client, confirmed_online_booking.customer)
    client.post(reverse("payment-initiate", args=[confirmed_online_booking.pk]))
    confirmed_online_booking.refresh_from_db()
    order_id = confirmed_online_booking.paymob_order_id

    # Fire the fake webhook (FakeProvider accepts hmac="valid")
    resp = client.post(
        reverse("paymob-webhook") + "?hmac=valid",
        {
            "obj": {
                "success": True,
                "order": {"id": order_id},
            }
        },
        content_type="application/json",
    )
    assert resp.status_code == 200

    confirmed_online_booking.refresh_from_db()
    assert confirmed_online_booking.payment_status == Booking.PaymentStatus.PAID
    assert LedgerEntry.objects.filter(
        booking=confirmed_online_booking,
        entry_type=LedgerEntry.EntryType.ONLINE_COMMISSION,
    ).exists()


@pytest.mark.django_db
def test_webhook_invalid_hmac_rejected(client):
    resp = client.post(
        reverse("paymob-webhook") + "?hmac=wrong",
        {"obj": {"success": True, "order": {"id": 999}}},
        content_type="application/json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_webhook_idempotent(client, confirmed_online_booking):
    auth_client(client, confirmed_online_booking.customer)
    client.post(reverse("payment-initiate", args=[confirmed_online_booking.pk]))
    confirmed_online_booking.refresh_from_db()
    order_id = confirmed_online_booking.paymob_order_id

    payload = {
        "obj": {
            "success": True,
            "order": {"id": order_id},
        }
    }
    client.post(reverse("paymob-webhook") + "?hmac=valid", payload, content_type="application/json")
    client.post(reverse("paymob-webhook") + "?hmac=valid", payload, content_type="application/json")

    # Commission recorded only once
    assert LedgerEntry.objects.filter(booking=confirmed_online_booking).count() == 1


# ── Cash commission via status transition ─────────────────────────────────────

@pytest.mark.django_db
def test_cash_booking_completion_records_commission(client, tasker, completed_cash_booking):
    # Re-set to in_progress so we can advance to completed via the API
    completed_cash_booking.status = Booking.Status.IN_PROGRESS
    completed_cash_booking.save()

    auth_client(client, tasker)
    resp = client.patch(
        reverse("booking-status", args=[completed_cash_booking.pk]),
        {"status": "completed"},
        content_type="application/json",
    )
    assert resp.status_code == 200
    assert LedgerEntry.objects.filter(
        booking=completed_cash_booking,
        entry_type=LedgerEntry.EntryType.CASH_COMMISSION,
    ).exists()


# ── Wallet ────────────────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_wallet_returns_ledger(client, tasker, completed_cash_booking):
    from payments.commission import record_cash_commission
    record_cash_commission(completed_cash_booking)

    auth_client(client, tasker)
    resp = client.get(reverse("wallet"))
    assert resp.status_code == 200
    data = resp.json()
    assert data["cash_commission_owed_egp"] > 0
    assert len(data["ledger"]) == 1


# ── Commission calc ───────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_commission_is_17_percent_by_default(db, tasker, completed_cash_booking):
    from payments.commission import record_cash_commission
    entry = record_cash_commission(completed_cash_booking)
    expected = round(300 * 17 / 100)
    assert entry.amount_egp == expected


# ── Suspension ────────────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_tasker_suspended_when_owed_exceeds_threshold(settings, db, customer, tasker):
    settings.COMMISSION_SUSPENSION_THRESHOLD_EGP = 10
    settings.COMMISSION_PERCENT = 17

    booking = Booking.objects.create(
        customer=customer, tasker=tasker, trade="plumbing",
        description="big job", address="Cairo",
        payment_method=Booking.PaymentMethod.CASH,
        status=Booking.Status.COMPLETED, quoted_price=200,
    )
    from payments.commission import record_cash_commission
    record_cash_commission(booking)  # 34 EGP > threshold of 10

    tasker.tasker_profile.refresh_from_db()
    assert not tasker.tasker_profile.verified


# ── No keys in repo ───────────────────────────────────────────────────────────

def test_no_paymob_keys_in_repo():
    import subprocess
    result = subprocess.run(
        ["git", "grep", "-r", "-i", "--fixed-strings", "paymob_api_key=sk"],
        capture_output=True, text=True,
        cwd="/Users/tharwathabib/Desktop/Khalasny",
    )
    # Exclude matches inside test files (which contain the pattern as a test string)
    leaks = [ln for ln in result.stdout.splitlines() if "/tests.py:" not in ln]
    assert not leaks, f"Real Paymob key found in repo! {leaks}"
