"""
PaymentProvider interface and concrete backends.

To add a new provider: subclass BasePaymentProvider, implement both methods,
then set PAYMENT_PROVIDER=<your_key> in env.
"""

import hashlib
import hmac
import logging
from abc import ABC, abstractmethod

import requests
from django.conf import settings

logger = logging.getLogger(__name__)


class BasePaymentProvider(ABC):
    @abstractmethod
    def create_payment_intent(self, booking) -> dict:
        """Return {"checkout_token": str, "order_id": str}."""

    @abstractmethod
    def verify_webhook(self, payload: dict, hmac_header: str) -> bool:
        """Return True if the webhook signature is valid."""


# ── Fake provider (tests + dev) ───────────────────────────────────────────────

class FakePaymentProvider(BasePaymentProvider):
    def create_payment_intent(self, booking) -> dict:
        logger.info("[FAKE PAYMENT] Creating intent for booking #%s", booking.pk)
        return {
            "checkout_token": f"fake_token_booking_{booking.pk}",
            "order_id": f"fake_order_{booking.pk}",
        }

    def verify_webhook(self, payload: dict, hmac_header: str) -> bool:
        return hmac_header == "valid"


# ── Paymob provider ───────────────────────────────────────────────────────────

class PaymobProvider(BasePaymentProvider):
    BASE_URL = "https://accept.paymob.com/api"

    def _authenticate(self) -> str:
        resp = requests.post(
            f"{self.BASE_URL}/auth/tokens",
            json={"api_key": settings.PAYMOB_API_KEY},
            timeout=10,
        )
        resp.raise_for_status()
        return resp.json()["token"]

    def _create_order(self, auth_token: str, booking) -> str:
        amount_cents = (booking.quoted_price or 0) * 100
        resp = requests.post(
            f"{self.BASE_URL}/ecommerce/orders",
            json={
                "auth_token": auth_token,
                "delivery_needed": False,
                "amount_cents": amount_cents,
                "currency": "EGP",
                "merchant_order_id": str(booking.pk),
                "items": [],
            },
            timeout=10,
        )
        resp.raise_for_status()
        return str(resp.json()["id"])

    def _create_payment_key(self, auth_token: str, order_id: str, booking) -> str:
        amount_cents = (booking.quoted_price or 0) * 100
        resp = requests.post(
            f"{self.BASE_URL}/acceptance/payment_keys",
            json={
                "auth_token": auth_token,
                "amount_cents": amount_cents,
                "expiration": 3600,
                "order_id": order_id,
                "currency": "EGP",
                "integration_id": settings.PAYMOB_INTEGRATION_ID,
                "billing_data": {
                    "first_name": booking.customer.name.split()[0],
                    "last_name": booking.customer.name.split()[-1],
                    "phone_number": booking.customer.phone,
                    "email": "NA",
                    "apartment": "NA",
                    "floor": "NA",
                    "street": "NA",
                    "building": "NA",
                    "shipping_method": "NA",
                    "postal_code": "NA",
                    "city": "NA",
                    "country": "EG",
                    "state": "NA",
                },
            },
            timeout=10,
        )
        resp.raise_for_status()
        return resp.json()["token"]

    def create_payment_intent(self, booking) -> dict:
        auth_token = self._authenticate()
        order_id = self._create_order(auth_token, booking)
        checkout_token = self._create_payment_key(auth_token, order_id, booking)
        return {"checkout_token": checkout_token, "order_id": order_id}

    def verify_webhook(self, payload: dict, hmac_header: str) -> bool:
        # Paymob HMAC: concatenate specific fields in defined order, then HMAC-SHA512
        fields = [
            "amount_cents", "created_at", "currency", "error_occured",
            "has_parent_transaction", "id", "integration_id", "is_3d_secure",
            "is_auth", "is_capture", "is_refunded", "is_standalone_payment",
            "is_voided", "order", "owner", "pending", "source_data.pan",
            "source_data.sub_type", "source_data.type", "success",
        ]
        obj = payload.get("obj", {})
        concat = "".join(str(obj.get(f, "")) for f in fields)
        expected = hmac.new(
            settings.PAYMOB_HMAC_SECRET.encode(),
            concat.encode(),
            hashlib.sha512,
        ).hexdigest()
        return hmac.compare_digest(expected, hmac_header)


# ── Factory ───────────────────────────────────────────────────────────────────

_PROVIDERS = {
    "paymob": PaymobProvider,
    "fake": FakePaymentProvider,
}


def get_provider() -> BasePaymentProvider:
    key = getattr(settings, "PAYMENT_PROVIDER", "fake")
    cls = _PROVIDERS.get(key)
    if cls is None:
        raise ValueError(f"Unknown PAYMENT_PROVIDER: '{key}'. Choose from: {list(_PROVIDERS)}")
    return cls()
