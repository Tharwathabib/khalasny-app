import pytest
from django.urls import reverse

from accounts.models import User
from marketplace.models import Booking, Review, TaskerProfile

# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture
def customer(db):
    return User.objects.create_user(
        phone="01011111111", password="Pass1234!", name="Customer A",
        role="customer", is_phone_verified=True,
    )


@pytest.fixture
def tasker(db):
    user = User.objects.create_user(
        phone="01022222222", password="Pass1234!", name="Tasker A",
        role="tasker", is_phone_verified=True,
    )
    TaskerProfile.objects.create(
        user=user, trade="plumbing", price_min=100, price_max=500,
        verified=True, area="Cairo",
    )
    return user


@pytest.fixture
def tasker_electrician(db):
    user = User.objects.create_user(
        phone="01055555555", password="Pass1234!", name="Tasker Electrician",
        role="tasker", is_phone_verified=True,
    )
    TaskerProfile.objects.create(
        user=user, trade="electrical", price_min=150, price_max=600,
        verified=True, area="Cairo",
    )
    return user


@pytest.fixture
def tasker_carpenter(db):
    user = User.objects.create_user(
        phone="01066666666", password="Pass1234!", name="Tasker Carpenter",
        role="tasker", is_phone_verified=True,
    )
    TaskerProfile.objects.create(
        user=user, trade="carpentry", price_min=200, price_max=800,
        verified=True, area="Cairo",
    )
    return user


@pytest.fixture
def tasker_cleaner(db):
    user = User.objects.create_user(
        phone="01077777777", password="Pass1234!", name="Tasker Cleaner",
        role="tasker", is_phone_verified=True,
    )
    TaskerProfile.objects.create(
        user=user, trade="cleaning", price_min=80, price_max=300,
        verified=True, area="Cairo",
    )
    return user


@pytest.fixture
def unverified_tasker(db):
    user = User.objects.create_user(
        phone="01033333333", password="Pass1234!", name="Tasker Unverified",
        role="tasker", is_phone_verified=True,
    )
    TaskerProfile.objects.create(
        user=user, trade="cleaning", price_min=50, price_max=200,
        verified=False,
    )
    return user


@pytest.fixture
def customer2(db):
    return User.objects.create_user(
        phone="01044444444", password="Pass1234!", name="Customer B",
        role="customer", is_phone_verified=True,
    )


def auth_client(client, user):
    from rest_framework_simplejwt.tokens import RefreshToken
    token = str(RefreshToken.for_user(user).access_token)
    client.defaults["HTTP_AUTHORIZATION"] = f"Bearer {token}"
    return client


@pytest.fixture
def booking(db, customer, tasker):
    return Booking.objects.create(
        customer=customer, tasker=tasker,
        trade="plumbing", description="Fix pipe", address="Cairo",
        payment_method="cash", status=Booking.Status.REQUESTED,
    )


@pytest.fixture
def confirmed_booking(booking):
    booking.status = Booking.Status.CONFIRMED
    booking.quoted_price = 300
    booking.save()
    return booking


@pytest.fixture
def completed_booking(booking):
    booking.status = Booking.Status.COMPLETED
    booking.quoted_price = 300
    booking.save()
    return booking


# ── Tasker list ───────────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_tasker_list_public(client, tasker):
    resp = client.get(reverse("tasker-list"))
    assert resp.status_code == 200
    assert len(resp.json()) == 1


@pytest.mark.django_db
def test_tasker_list_filters_by_trade(client, tasker):
    resp = client.get(reverse("tasker-list") + "?trade=plumbing")
    assert resp.status_code == 200
    assert resp.json()[0]["trade"] == "plumbing"


@pytest.mark.django_db
def test_tasker_list_hides_unverified(client, unverified_tasker):
    resp = client.get(reverse("tasker-list"))
    assert resp.status_code == 200
    assert len(resp.json()) == 0


@pytest.mark.django_db
def test_tasker_detail_public(client, tasker):
    pk = tasker.tasker_profile.pk
    resp = client.get(reverse("tasker-detail", args=[pk]))
    assert resp.status_code == 200
    assert resp.json()["name"] == "Tasker A"


# ── Tasker me ─────────────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_tasker_me_requires_tasker_role(client, customer):
    auth_client(client, customer)
    resp = client.get(reverse("tasker-me"))
    assert resp.status_code == 403


@pytest.mark.django_db
def test_tasker_me_get(client, tasker):
    auth_client(client, tasker)
    resp = client.get(reverse("tasker-me"))
    assert resp.status_code == 200
    assert resp.json()["trade"] == "plumbing"


@pytest.mark.django_db
def test_tasker_me_patch(client, tasker):
    auth_client(client, tasker)
    resp = client.patch(
        reverse("tasker-me"),
        {"bio": "Expert plumber", "price_max": 600},
        content_type="application/json",
    )
    assert resp.status_code == 200
    tasker.tasker_profile.refresh_from_db()
    assert tasker.tasker_profile.bio == "Expert plumber"
    assert tasker.tasker_profile.price_max == 600


@pytest.mark.django_db
def test_tasker_me_patch_price_max_lt_min_rejected(client, tasker):
    auth_client(client, tasker)
    resp = client.patch(
        reverse("tasker-me"),
        {"price_max": 50},  # less than price_min=100
        content_type="application/json",
    )
    assert resp.status_code == 400


# ── Bookings ──────────────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_customer_can_create_booking(client, customer, tasker):
    auth_client(client, customer)
    resp = client.post(
        reverse("booking-list-create"),
        {
            "tasker": tasker.pk,
            "description": "Fix sink",
            "address": "Giza",
            "payment_method": "cash",
        },
        content_type="application/json",
    )
    assert resp.status_code == 201
    assert Booking.objects.filter(customer=customer).count() == 1


@pytest.mark.django_db
def test_tasker_cannot_create_booking(client, tasker):
    auth_client(client, tasker)
    resp = client.post(
        reverse("booking-list-create"),
        {"tasker": tasker.pk, "description": "x", "address": "x", "payment_method": "cash"},
        content_type="application/json",
    )
    assert resp.status_code == 403


@pytest.mark.django_db
def test_booking_unverified_tasker_rejected(client, customer, unverified_tasker):
    auth_client(client, customer)
    resp = client.post(
        reverse("booking-list-create"),
        {
            "tasker": unverified_tasker.pk,
            "description": "Clean house",
            "address": "Cairo",
            "payment_method": "cash",
        },
        content_type="application/json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_customer_sees_own_bookings(client, customer, booking):
    auth_client(client, customer)
    resp = client.get(reverse("booking-list-create"))
    assert resp.status_code == 200
    assert len(resp.json()) == 1


@pytest.mark.django_db
def test_other_customer_cannot_see_booking(client, customer2, booking):
    auth_client(client, customer2)
    resp = client.get(reverse("booking-list-create"))
    assert resp.status_code == 200
    assert len(resp.json()) == 0


# ── Booking status transitions ────────────────────────────────────────────────

@pytest.mark.django_db
def test_tasker_confirms_with_price(client, tasker, booking):
    auth_client(client, tasker)
    resp = client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "confirmed", "quoted_price": 350},
        content_type="application/json",
    )
    assert resp.status_code == 200
    booking.refresh_from_db()
    assert booking.status == Booking.Status.CONFIRMED
    assert booking.quoted_price == 350


@pytest.mark.django_db
def test_tasker_confirm_requires_quoted_price(client, tasker, booking):
    auth_client(client, tasker)
    resp = client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "confirmed"},
        content_type="application/json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_full_tasker_lifecycle(client, tasker, booking):
    auth_client(client, tasker)
    client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "confirmed", "quoted_price": 300},
        content_type="application/json",
    )
    client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "in_progress"},
        content_type="application/json",
    )
    resp = client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "completed"},
        content_type="application/json",
    )
    assert resp.status_code == 200
    booking.refresh_from_db()
    assert booking.status == Booking.Status.COMPLETED


@pytest.mark.django_db
def test_customer_cannot_advance_status(client, customer, booking):
    auth_client(client, customer)
    resp = client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "confirmed", "quoted_price": 300},
        content_type="application/json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_customer_can_cancel_requested(client, customer, booking):
    auth_client(client, customer)
    resp = client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "cancelled"},
        content_type="application/json",
    )
    assert resp.status_code == 200
    booking.refresh_from_db()
    assert booking.status == Booking.Status.CANCELLED


@pytest.mark.django_db
def test_cannot_cancel_in_progress(client, customer, booking):
    booking.status = Booking.Status.IN_PROGRESS
    booking.save()
    auth_client(client, customer)
    resp = client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "cancelled"},
        content_type="application/json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_outsider_cannot_update_status(client, customer2, booking):
    auth_client(client, customer2)
    resp = client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "cancelled"},
        content_type="application/json",
    )
    assert resp.status_code == 403


# ── Reviews ───────────────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_customer_can_review_completed_booking(client, customer, tasker, completed_booking):
    auth_client(client, customer)
    resp = client.post(
        reverse("booking-review", args=[completed_booking.pk]),
        {"rating": 5, "comment": "Great work!"},
        content_type="application/json",
    )
    assert resp.status_code == 201
    assert Review.objects.filter(booking=completed_booking).exists()
    tasker.tasker_profile.refresh_from_db()
    assert tasker.tasker_profile.rating_count == 1
    assert tasker.tasker_profile.rating_sum == 5


@pytest.mark.django_db
def test_jobs_completed_increments_on_status_completion(client, tasker, booking):
    auth_client(client, tasker)
    client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "confirmed", "quoted_price": 300},
        content_type="application/json",
    )
    client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "in_progress"},
        content_type="application/json",
    )
    client.patch(
        reverse("booking-status", args=[booking.pk]),
        {"status": "completed"},
        content_type="application/json",
    )
    tasker.tasker_profile.refresh_from_db()
    assert tasker.tasker_profile.jobs_completed == 1


@pytest.mark.django_db
def test_booking_detail_returns_single_booking(client, customer, booking):
    auth_client(client, customer)
    resp = client.get(reverse("booking-detail", args=[booking.pk]))
    assert resp.status_code == 200
    assert resp.json()["id"] == booking.pk


@pytest.mark.django_db
def test_booking_detail_outsider_gets_404(client, customer2, booking):
    auth_client(client, customer2)
    resp = client.get(reverse("booking-detail", args=[booking.pk]))
    assert resp.status_code == 404


@pytest.mark.django_db
def test_cannot_review_non_completed_booking(client, customer, booking):
    auth_client(client, customer)
    resp = client.post(
        reverse("booking-review", args=[booking.pk]),
        {"rating": 4, "comment": "OK"},
        content_type="application/json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_second_review_rejected(client, customer, completed_booking):
    auth_client(client, customer)
    client.post(
        reverse("booking-review", args=[completed_booking.pk]),
        {"rating": 5, "comment": "First"},
        content_type="application/json",
    )
    resp = client.post(
        reverse("booking-review", args=[completed_booking.pk]),
        {"rating": 3, "comment": "Second"},
        content_type="application/json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_tasker_cannot_review(client, tasker, completed_booking):
    auth_client(client, tasker)
    resp = client.post(
        reverse("booking-review", args=[completed_booking.pk]),
        {"rating": 5, "comment": "Self review"},
        content_type="application/json",
    )
    assert resp.status_code == 403


@pytest.mark.django_db
def test_rating_average_updates_correctly(client, customer, tasker, db):
    auth_client(client, customer)
    # Create and complete two bookings
    for rating in [4, 2]:
        b = Booking.objects.create(
            customer=customer, tasker=tasker, trade="plumbing",
            description="job", address="Cairo",
            payment_method="cash", status=Booking.Status.COMPLETED,
            quoted_price=200,
        )
        client.post(
            reverse("booking-review", args=[b.pk]),
            {"rating": rating},
            content_type="application/json",
        )

    tasker.tasker_profile.refresh_from_db()
    assert tasker.tasker_profile.rating_count == 2
    assert tasker.tasker_profile.rating_sum == 6
    assert tasker.tasker_profile.rating_average == 3.0
