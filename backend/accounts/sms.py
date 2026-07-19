import logging

from django.conf import settings

logger = logging.getLogger(__name__)


class ConsoleSMSBackend:
    def send(self, phone: str, message: str) -> None:
        logger.info("[SMS → %s] %s", phone, message)
        print(f"\n{'='*50}\n📱 OTP for {phone}: {message}\n{'='*50}\n", flush=True)


class ProviderSMSBackend:
    """Stub — wire to Vonage/Twilio/SMSMisr when credentials are ready."""

    def send(self, phone: str, message: str) -> None:
        raise NotImplementedError("Configure a real SMS provider in settings.")


def send_sms(phone: str, message: str) -> None:
    backend_path = getattr(settings, "SMS_BACKEND", "console")
    if backend_path == "provider":
        backend = ProviderSMSBackend()
    else:
        backend = ConsoleSMSBackend()
    backend.send(phone, message)
