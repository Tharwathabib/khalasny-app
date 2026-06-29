from drf_spectacular.utils import OpenApiResponse, extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import DeviceToken

_token_body = inline_serializer("DeviceTokenBody", {"token": serializers.CharField()})


class DeviceTokenView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=_token_body, responses={201: OpenApiResponse(description="Token registered")}, tags=["notifications"], summary="Register an Expo push token")
    def post(self, request):
        token = request.data.get("token", "").strip()
        if not token:
            return Response({"detail": "token is required."}, status=status.HTTP_400_BAD_REQUEST)

        obj, created = DeviceToken.objects.update_or_create(
            user=request.user,
            token=token,
            defaults={"is_active": True},
        )
        return Response(
            {"detail": "registered" if created else "updated"},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    @extend_schema(request=_token_body, responses={204: None}, tags=["notifications"], summary="Deregister an Expo push token")
    def delete(self, request):
        token = request.data.get("token", "").strip()
        DeviceToken.objects.filter(user=request.user, token=token).update(is_active=False)
        return Response(status=status.HTTP_204_NO_CONTENT)
