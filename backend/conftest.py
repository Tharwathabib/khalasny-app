import pytest
from django.core.cache import cache


@pytest.fixture(autouse=True)
def disable_throttling(settings):
    settings.REST_FRAMEWORK = {
        **settings.REST_FRAMEWORK,
        "DEFAULT_THROTTLE_CLASSES": [],
        "DEFAULT_THROTTLE_RATES": {},
    }
    # Clear throttle cache state accumulated by previous requests in this test run
    cache.clear()
    yield
    cache.clear()
