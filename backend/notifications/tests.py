from unittest.mock import patch

import pytest
from django.urls import reverse

from accounts.models import User
from marketplace.models import Booking, TaskerProfile
from notifications.models import DeviceToken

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
def booking(db, customer, tasker):
    return Booking.objects.create(
        customer=customer, tasker=tasker, trade="plumbing",
        description="Fix pipe", address="Cairo",
        payment_method="cash", status=Booking.Status.REQUESTED,
        quoted_price=300,
    )


def auth_client(client, user):
    from rest_framework_simplejwt.tokens import RefreshToken
    token = str(RefreshToken.for_user(user).access_token)
    client.defaults["HTTP_AUTHORIZATION"] = f"Bearer {token}"
    return client


# ── Device token registration ─────────────────────────────────────────────────

@pytest.mark.django_db
def test_register_device_token(client, customer):
    auth_client(client, customer)
    resp = client.post(
        reverse("device-token"),
        {"token": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"},
        content_type="application/json",
    )
    assert resp.status_code == 201
    assert DeviceToken.objects.filter(user=customer, is_active=True).count() == 1


@pytest.mark.django_db
def test_register_same_token_twice_is_idempotent(client, customer):
    auth_client(client, customer)
    token_val = "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
    client.post(reverse("device-token"), {"token": token_val}, content_type="application/json")
    client.post(reverse("device-token"), {"token": token_val}, content_type="application/json")
    assert DeviceToken.objects.filter(user=customer).count() == 1


@pytest.mark.django_db
def test_deregister_device_token(client, customer):
    token_val = "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]"
    DeviceToken.objects.create(user=customer, token=token_val)
    auth_client(client, customer)
    resp = client.delete(
        reverse("device-token"),
        {"token": token_val},
        content_type="application/json",
    )
    assert resp.status_code == 204
    assert not DeviceToken.objects.get(user=customer, token=token_val).is_active


# ── Push notification tasks ───────────────────────────────────────────────────

@pytest.mark.django_db
def test_new_booking_sends_push_when_token_exists(booking, tasker):
    DeviceToken.objects.create(user=tasker, token="ExponentPushToken[tasker]")

    with patch("notifications.push.ConsolePushBackend.send") as mock_send:
        from notifications.tasks import notify_tasker_new_booking
        notify_tasker_new_booking(booking.pk)
        mock_send.assert_called_once()
        args = mock_send.call_args[0]
        assert "ExponentPushToken[tasker]" in args[0]


@pytest.mark.django_db
def test_new_booking_sms_fallback_when_no_token(booking, tasker):
    # tasker has no device token
    with patch("accounts.sms.ConsoleSMSBackend.send") as mock_sms:
        from notifications.tasks import notify_tasker_new_booking
        notify_tasker_new_booking(booking.pk)
        mock_sms.assert_called_once()
        call_args = mock_sms.call_args[0]
        assert call_args[0] == tasker.phone


@pytest.mark.django_db
def test_status_change_notifies_customer(booking, customer, tasker):
    DeviceToken.objects.create(user=customer, token="ExponentPushToken[customer]")
    booking.status = Booking.Status.CONFIRMED
    booking.quoted_price = 300
    booking.save()

    with patch("notifications.push.ConsolePushBackend.send") as mock_send:
        from notifications.tasks import notify_party_status_change
        notify_party_status_change(booking.pk, "confirmed")
        mock_send.assert_called_once()
        tokens_notified = mock_send.call_args[0][0]
        assert "ExponentPushToken[customer]" in tokens_notified


@pytest.mark.django_db
def test_review_notification_sent_to_tasker(booking, tasker):
    from marketplace.models import Review
    DeviceToken.objects.create(user=tasker, token="ExponentPushToken[tasker]")
    booking.status = Booking.Status.COMPLETED
    booking.save()
    Review.objects.create(booking=booking, rating=5, comment="Great!")

    with patch("notifications.push.ConsolePushBackend.send") as mock_send:
        from notifications.tasks import notify_tasker_review_received
        notify_tasker_review_received(booking.pk)
        mock_send.assert_called_once()


@pytest.mark.django_db
def test_timeout_task_fires_when_still_requested(booking, customer):
    DeviceToken.objects.create(user=customer, token="ExponentPushToken[customer]")

    with patch("notifications.push.ConsolePushBackend.send") as mock_send:
        from notifications.tasks import tasker_no_response_timeout
        tasker_no_response_timeout(booking.pk)
        mock_send.assert_called_once()


@pytest.mark.django_db
def test_timeout_task_skipped_when_already_confirmed(booking):
    booking.status = Booking.Status.CONFIRMED
    booking.save()

    with patch("notifications.push.ConsolePushBackend.send") as mock_send:
        from notifications.tasks import tasker_no_response_timeout
        tasker_no_response_timeout(booking.pk)
        mock_send.assert_not_called()


# ── Booking creation triggers task ────────────────────────────────────────────

@pytest.mark.django_db
def test_creating_booking_via_api_enqueues_notification(client, customer, tasker):
    auth_client(client, customer)
    with patch("notifications.tasks.notify_tasker_new_booking.delay") as mock_task:
        resp = client.post(
            reverse("booking-list-create"),
            {
                "tasker": tasker.pk,
                "description": "Fix sink",
                "address": "Cairo",
                "payment_method": "cash",
            },
            content_type="application/json",
        )
        assert resp.status_code == 201
        mock_task.assert_called_once()
