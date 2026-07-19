from .base import *  # noqa: F401, F403
import sentry_sdk
from sentry_sdk.integrations.django import DjangoIntegration
from sentry_sdk.integrations.celery import CeleryIntegration

DEBUG = False

SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

# Extra security headers
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
X_FRAME_OPTIONS = "DENY"

# Trust the X-Forwarded-Proto header from App Runner / ALB
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# ── Sentry ─────────────────────────────────────────────────────────────────────
import os as _os  # noqa: E402
_sentry_dsn = _os.environ.get("SENTRY_DSN", "")
if _sentry_dsn:
    sentry_sdk.init(
        dsn=_sentry_dsn,
        integrations=[DjangoIntegration(), CeleryIntegration()],
        traces_sample_rate=0.2,
        profiles_sample_rate=0.1,
        send_default_pii=False,
        environment="production",
    )

# ── S3 media storage ───────────────────────────────────────────────────────────
import json, os  # noqa: E402

AWS_STORAGE_BUCKET_NAME = env("AWS_STORAGE_BUCKET", default="")
AWS_S3_REGION_NAME = env("AWS_S3_REGION", default="me-south-1")
AWS_S3_CUSTOM_DOMAIN = env("MEDIA_CDN_URL", default="").lstrip("https://")
AWS_S3_FILE_OVERWRITE = False
AWS_DEFAULT_ACL = None
DEFAULT_FILE_STORAGE = "storages.backends.s3boto3.S3Boto3Storage"

# ── DB password from Secrets Manager JSON ─────────────────────────────────────
# App Runner injects the secret JSON as DB_PASSWORD_JSON env var
_db_secret_json = os.environ.get("DB_PASSWORD_JSON", "")
if _db_secret_json:
    try:
        _db_secret = json.loads(_db_secret_json)
        DATABASES["default"]["PASSWORD"] = _db_secret.get("password", "")
    except (json.JSONDecodeError, KeyError):
        pass
