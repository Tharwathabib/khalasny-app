"""
Push notification backends.

ConsolePushBackend  — logs to console (dev/test).
ExpoPushBackend     — calls Expo Push Notifications API (production).
"""

import logging

import requests
from django.conf import settings

logger = logging.getLogger(__name__)

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"


class ConsolePushBackend:
    def send(self, tokens: list[str], title: str, body: str, data: dict | None = None) -> None:
        for token in tokens:
            logger.info("[PUSH → %s] %s: %s", token, title, body)


class ExpoPushBackend:
    def send(self, tokens: list[str], title: str, body: str, data: dict | None = None) -> None:
        if not tokens:
            return
        messages = [
            {"to": token, "title": title, "body": body, "data": data or {}}
            for token in tokens
        ]
        try:
            resp = requests.post(EXPO_PUSH_URL, json=messages, timeout=10)
            resp.raise_for_status()
            for ticket in resp.json().get("data", []):
                if ticket.get("status") == "error":
                    logger.warning("Expo push error: %s", ticket.get("message"))
        except Exception as exc:
            logger.error("Expo push failed: %s", exc)


def get_push_backend():
    if getattr(settings, "PUSH_BACKEND", "console") == "expo":
        return ExpoPushBackend()
    return ConsolePushBackend()


def send_push(user, title: str, body: str, data: dict | None = None) -> bool:
    """
    Send a push notification to all active device tokens for a user.
    Returns True if at least one token exists, False if SMS fallback should be used.
    """
    from .models import DeviceToken

    tokens = list(
        DeviceToken.objects.filter(user=user, is_active=True).values_list("token", flat=True)
    )
    if not tokens:
        return False
    get_push_backend().send(tokens, title, body, data)
    return True
