from datetime import timedelta

import pytest
from django.urls import reverse
from django.utils import timezone

from .models import OTP, User


@pytest.fixture
def customer_payload():
    return {
        "phone": "01012345679",
        "name": "Test Customer",
        "password": "TestPass123!",
        "role": "customer",
    }


@pytest.fixture
def tasker_payload():
    return {
        "phone": "01112345679",
        "name": "Test Tasker",
        "password": "TestPass123!",
        "role": "tasker",
        "tasker_profile": {
            "trade": "plumbing",
            "price_min": 100,
            "price_max": 500,
        },
    }


# ── Signup ────────────────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_signup_customer_creates_user_and_pending_otp(client, customer_payload):
    resp = client.post(reverse("auth-signup"), customer_payload, content_type="application/json")
    assert resp.status_code == 201
    user = User.objects.get(phone=customer_payload["phone"])
    assert not user.is_phone_verified
    assert OTP.objects.filter(user=user, consumed=False).exists()


@pytest.mark.django_db
def test_signup_tasker_creates_profile(client, tasker_payload):
    resp = client.post(reverse("auth-signup"), tasker_payload, content_type="application/json")
    assert resp.status_code == 201
    user = User.objects.get(phone=tasker_payload["phone"])
    assert hasattr(user, "tasker_profile")
    assert user.tasker_profile.trade == "plumbing"


@pytest.mark.django_db
def test_signup_tasker_requires_profile(client):
    payload = {
        "phone": "01212345679",
        "name": "Missing Profile",
        "password": "TestPass123!",
        "role": "tasker",
    }
    resp = client.post(reverse("auth-signup"), payload, content_type="application/json")
    assert resp.status_code == 400


@pytest.mark.django_db
def test_signup_tasker_price_max_lt_min_rejected(client):
    payload = {
        "phone": "01212345670",
        "name": "Bad Price",
        "password": "TestPass123!",
        "role": "tasker",
        "tasker_profile": {"trade": "cleaning", "price_min": 500, "price_max": 100},
    }
    resp = client.post(reverse("auth-signup"), payload, content_type="application/json")
    assert resp.status_code == 400


@pytest.mark.django_db
def test_signup_duplicate_phone_rejected(client, customer_payload):
    client.post(reverse("auth-signup"), customer_payload, content_type="application/json")
    resp = client.post(reverse("auth-signup"), customer_payload, content_type="application/json")
    assert resp.status_code == 400


# ── OTP verify ────────────────────────────────────────────────────────────────

@pytest.mark.django_db
def test_verify_otp_returns_tokens(client, customer_payload):
    client.post(reverse("auth-signup"), customer_payload, content_type="application/json")
    user = User.objects.get(phone=customer_payload["phone"])
    otp = OTP.objects.filter(user=user, consumed=False).latest("created_at")

    resp = client.post(
        reverse("auth-verify-otp"),
        {"phone": user.phone, "code": otp.code},
        content_type="application/json",
    )
    assert resp.status_code == 200
    assert "access" in resp.json()
    assert "refresh" in resp.json()
    user.refresh_from_db()
    assert user.is_phone_verified


@pytest.mark.django_db
def test_verify_otp_wrong_code_rejected(client, customer_payload):
    client.post(reverse("auth-signup"), customer_payload, content_type="application/json")
    user = User.objects.get(phone=customer_payload["phone"])

    resp = client.post(
        reverse("auth-verify-otp"),
        {"phone": user.phone, "code": "000000"},
        content_type="application/json",
    )
    assert resp.status_code == 400


@pytest.mark.django_db
def test_verify_otp_expired_rejected(client, customer_payload):
    client.post(reverse("auth-signup"), customer_payload, content_type="application/json")
    user = User.objects.get(phone=customer_payload["phone"])
    otp = OTP.objects.filter(user=user, consumed=False).latest("created_at")
    otp.expires_at = timezone.now() - timedelta(minutes=1)
    otp.save()

    resp = client.post(
        reverse("auth-verify-otp"),
        {"phone": user.phone, "code": otp.code},
        content_type="application/json",
    )
    assert resp.status_code == 400


# ── Login ─────────────────────────────────────────────────────────────────────

@pytest.fixture
def verified_user(db, customer_payload, client):
    client.post(reverse("auth-signup"), customer_payload, content_type="application/json")
    user = User.objects.get(phone=customer_payload["phone"])
    otp = OTP.objects.filter(user=user, consumed=False).latest("created_at")
    client.post(
        reverse("auth-verify-otp"),
        {"phone": user.phone, "code": otp.code},
        content_type="application/json",
    )
    user.refresh_from_db()
    return user


@pytest.mark.django_db
def test_login_before_verification_rejected(client, customer_payload):
    client.post(reverse("auth-signup"), customer_payload, content_type="application/json")
    resp = client.post(
        reverse("auth-login"),
        {"phone": customer_payload["phone"], "password": customer_payload["password"]},
        content_type="application/json",
    )
    assert resp.status_code == 403
    assert "verify" in resp.json()["detail"].lower()


@pytest.mark.django_db
def test_login_after_verification_succeeds(client, verified_user, customer_payload):
    resp = client.post(
        reverse("auth-login"),
        {"phone": customer_payload["phone"], "password": customer_payload["password"]},
        content_type="application/json",
    )
    assert resp.status_code == 200
    assert "access" in resp.json()


@pytest.mark.django_db
def test_login_wrong_password_generic_error(client, verified_user, customer_payload):
    resp = client.post(
        reverse("auth-login"),
        {"phone": customer_payload["phone"], "password": "WrongPassword!"},
        content_type="application/json",
    )
    assert resp.status_code == 400
    body = str(resp.json())
    assert "Invalid credentials" in body


@pytest.mark.django_db
def test_login_unknown_phone_same_generic_error(client):
    resp = client.post(
        reverse("auth-login"),
        {"phone": "01099999999", "password": "AnyPassword!"},
        content_type="application/json",
    )
    assert resp.status_code == 400
    body = str(resp.json())
    assert "Invalid credentials" in body
