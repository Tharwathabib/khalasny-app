import logging
import random
import string
from datetime import timedelta

logger = logging.getLogger(__name__)

from django.db import transaction
from django.utils import timezone
from drf_spectacular.utils import OpenApiResponse, extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView  # re-exported for URL

from marketplace.models import TaskerProfile

from .models import OTP, User
from .serializers import LoginSerializer, SignupSerializer, VerifyOTPSerializer
from .sms import send_sms

_token_response = inline_serializer(
    "TokenPair",
    fields={
        "access": serializers.CharField(),
        "refresh": serializers.CharField(),
    },
)


class AuthThrottle(AnonRateThrottle):
    rate = "10/minute"


def _generate_otp_code():
    return "".join(random.choices(string.digits, k=6))


def _issue_tokens(user):
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }


class SignupView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthThrottle]

    @extend_schema(
        request=SignupSerializer,
        responses={201: OpenApiResponse(description="Account created. Verify phone.")},
        tags=["auth"],
        summary="Register a new user (customer or tasker)",
    )
    @transaction.atomic
    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = User.objects.create_user(
            phone=data["phone"],
            password=data["password"],
            name=data["name"],
            role=data["role"],
        )

        if data["role"] == User.Role.TASKER:
            tp = data["tasker_profile"]
            TaskerProfile.objects.create(
                user=user,
                trade=tp["trade"],
                bio=tp.get("bio", ""),
                area=tp.get("area", ""),
                price_min=tp["price_min"],
                price_max=tp["price_max"],
            )

        code = _generate_otp_code()
        OTP.objects.create(
            user=user,
            code=code,
            expires_at=timezone.now() + timedelta(minutes=10),
        )
        try:
            send_sms(user.phone, f"Your Khalasny verification code is: {code}")
        except Exception:
            logger.exception("SMS delivery failed for %s — OTP created but not delivered", user.phone)

        return Response(
            {"detail": "Account created. Verify your phone to continue."},
            status=status.HTTP_201_CREATED,
        )


class VerifyOTPView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthThrottle]

    @extend_schema(
        request=VerifyOTPSerializer,
        responses={200: _token_response},
        tags=["auth"],
        summary="Verify OTP and receive JWT tokens",
    )
    @transaction.atomic
    def post(self, request):
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        phone = serializer.validated_data["phone"]
        code = serializer.validated_data["code"]

        try:
            user = User.objects.get(phone=phone)
        except User.DoesNotExist:
            return Response(
                {"detail": "Invalid phone or code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        otp = (
            OTP.objects.filter(user=user, consumed=False)
            .order_by("-created_at")
            .first()
        )

        if otp is None or not otp.is_valid:
            return Response(
                {"detail": "OTP has expired or is no longer valid. Request a new one."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if otp.code != code:
            otp.attempts += 1
            otp.save(update_fields=["attempts"])
            return Response(
                {"detail": "Invalid phone or code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        otp.consumed = True
        otp.save(update_fields=["consumed"])
        user.is_phone_verified = True
        user.save(update_fields=["is_phone_verified"])

        return Response(_issue_tokens(user), status=status.HTTP_200_OK)


class LoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [AuthThrottle]

    @extend_schema(
        request=LoginSerializer,
        responses={200: _token_response},
        tags=["auth"],
        summary="Login with phone + password",
    )
    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]

        if not user.is_phone_verified:
            return Response(
                {"detail": "Phone number not verified. Please verify your OTP first."},
                status=status.HTTP_403_FORBIDDEN,
            )

        return Response(_issue_tokens(user), status=status.HTTP_200_OK)


class MeView(APIView):
    @extend_schema(
        responses={200: inline_serializer("Me", {
            "id": serializers.IntegerField(),
            "phone": serializers.CharField(),
            "name": serializers.CharField(),
            "role": serializers.CharField(),
        })},
        tags=["auth"],
        summary="Get current user info",
    )
    def get(self, request):
        user = request.user
        return Response({
            "id": user.pk,
            "phone": user.phone,
            "name": user.name,
            "role": user.role,
            "is_dev": user.is_dev,
        })


class DevOTPView(APIView):
    """DEV ONLY — returns the latest unconsumed OTP for a phone number."""

    permission_classes = [AllowAny]

    def get(self, request):
        from django.conf import settings
        if not settings.DEBUG:
            from rest_framework.exceptions import NotFound
            raise NotFound()
        phone = request.query_params.get("phone", "")
        try:
            user = User.objects.get(phone=phone)
        except User.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        otp = OTP.objects.filter(user=user, consumed=False).order_by("-created_at").first()
        if not otp:
            return Response({"detail": "No active OTP."}, status=status.HTTP_404_NOT_FOUND)
        return Response({"code": otp.code, "expires_at": otp.expires_at})


__all__ = ["SignupView", "VerifyOTPView", "LoginView", "MeView", "TokenRefreshView", "DevOTPView"]
