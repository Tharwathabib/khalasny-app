from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import DevOTPView, LoginView, MeView, SignupView, VerifyOTPView

urlpatterns = [
    path("signup/", SignupView.as_view(), name="auth-signup"),
    path("verify-otp/", VerifyOTPView.as_view(), name="auth-verify-otp"),
    path("login/", LoginView.as_view(), name="auth-login"),
    path("refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("me/", MeView.as_view(), name="auth-me"),
    path("dev-otp/", DevOTPView.as_view(), name="auth-dev-otp"),
]
