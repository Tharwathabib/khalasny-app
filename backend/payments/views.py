import logging

from django.db import transaction
from django.db.models import Sum
from django.views.decorators.csrf import csrf_exempt
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from marketplace.models import Booking

from .commission import record_online_commission
from .models import LedgerEntry
from .providers import get_provider

logger = logging.getLogger(__name__)


# ── Initiate online payment ───────────────────────────────────────────────────

class InitiatePaymentView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses={200: inline_serializer("CheckoutToken", {"checkout_token": serializers.CharField()})},
        tags=["payments"],
        summary="Initiate Paymob payment for a confirmed booking",
    )
    @transaction.atomic
    def post(self, request, pk):
        try:
            booking = Booking.objects.select_related("customer", "tasker").get(
                pk=pk, customer=request.user
            )
        except Booking.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        if booking.payment_method != Booking.PaymentMethod.ONLINE:
            return Response(
                {"detail": "This booking uses cash payment."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if booking.status != Booking.Status.CONFIRMED:
            return Response(
                {"detail": "Payment can only be initiated for confirmed bookings."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if booking.payment_status == Booking.PaymentStatus.PAID:
            return Response(
                {"detail": "Booking is already paid."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        provider = get_provider()
        result = provider.create_payment_intent(booking)

        booking.paymob_order_id = result["order_id"]
        booking.payment_status = Booking.PaymentStatus.PENDING
        booking.save(update_fields=["paymob_order_id", "payment_status", "updated_at"])

        return Response({"checkout_token": result["checkout_token"]})


# ── Paymob webhook ────────────────────────────────────────────────────────────

@extend_schema(exclude=True)
@api_view(["POST"])
@permission_classes([AllowAny])
@csrf_exempt
def paymob_webhook(request):
    hmac_header = request.query_params.get("hmac", "")
    payload = request.data

    provider = get_provider()
    if not provider.verify_webhook(payload, hmac_header):
        logger.warning("Paymob webhook: invalid HMAC signature")
        return Response({"detail": "Invalid signature."}, status=status.HTTP_400_BAD_REQUEST)

    obj = payload.get("obj", {})
    success = obj.get("success", False)
    raw_order = obj.get("order", {})
    # Support both numeric id (Paymob) and string id (fake provider in tests)
    order_id = str(raw_order.get("id", raw_order) if isinstance(raw_order, dict) else raw_order)

    if not success or not order_id:
        return Response({"detail": "Ignored."})

    with transaction.atomic():
        try:
            booking = Booking.objects.select_related("tasker__tasker_profile").get(
                paymob_order_id=order_id
            )
        except Booking.DoesNotExist:
            logger.warning("Paymob webhook: no booking found for order_id %s", order_id)
            return Response({"detail": "Booking not found."}, status=status.HTTP_404_NOT_FOUND)

        if booking.payment_status == Booking.PaymentStatus.PAID:
            return Response({"detail": "Already processed."})

        booking.payment_status = Booking.PaymentStatus.PAID
        booking.save(update_fields=["payment_status", "updated_at"])
        record_online_commission(booking)
        logger.info("Booking #%s marked paid via Paymob webhook", booking.pk)

    return Response({"detail": "ok"})


# ── Wallet ────────────────────────────────────────────────────────────────────

class WalletView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses={200: inline_serializer("WalletSummary", {
            "online_commission_owed_egp": serializers.DecimalField(max_digits=10, decimal_places=2),
            "cash_commission_owed_egp": serializers.DecimalField(max_digits=10, decimal_places=2),
            "total_commission_owed_egp": serializers.DecimalField(max_digits=10, decimal_places=2),
            "ledger": serializers.ListField(),
        })},
        tags=["payments"],
        summary="Get tasker wallet summary and ledger",
    )
    def get(self, request):
        user = request.user
        entries = LedgerEntry.objects.filter(tasker=user).select_related("booking")

        online_owed = (
            entries.filter(entry_type=LedgerEntry.EntryType.ONLINE_COMMISSION)
            .aggregate(total=Sum("amount_egp"))["total"] or 0
        )
        cash_owed = (
            entries.filter(entry_type=LedgerEntry.EntryType.CASH_COMMISSION)
            .aggregate(total=Sum("amount_egp"))["total"] or 0
        )

        ledger = [
            {
                "id": e.pk,
                "type": e.entry_type,
                "amount_egp": e.amount_egp,
                "description": e.description,
                "booking_id": e.booking_id,
                "created_at": e.created_at,
            }
            for e in entries[:50]
        ]

        return Response(
            {
                "online_commission_owed_egp": online_owed,
                "cash_commission_owed_egp": cash_owed,
                "total_commission_owed_egp": online_owed + cash_owed,
                "ledger": ledger,
            }
        )
