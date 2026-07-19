from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Booking, Review, TaskerProfile
from .permissions import IsBookingParticipant, IsCustomer, IsDevUser, IsTasker
from .serializers import (
    BookingCreateSerializer,
    BookingDetailSerializer,
    BookingListSerializer,
    BookingStatusSerializer,
    PendingTaskerSerializer,
    ReviewCreateSerializer,
    ReviewSerializer,
    TaskerProfileDetailSerializer,
    TaskerProfileListSerializer,
    TaskerProfileUpdateSerializer,
)

# ── Taskers ───────────────────────────────────────────────────────────────────

class TaskerListView(generics.ListAPIView):
    serializer_class = TaskerProfileListSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = TaskerProfile.objects.filter(verified=True).select_related("user")
        trade = self.request.query_params.get("trade")
        if trade:
            qs = qs.filter(trade=trade)
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(Q(user__name__icontains=search) | Q(area__icontains=search))
        return qs.order_by("-verified", "-rating_count")


class TaskerDetailView(generics.RetrieveAPIView):
    serializer_class = TaskerProfileDetailSerializer
    permission_classes = [AllowAny]
    queryset = TaskerProfile.objects.filter(verified=True).select_related("user")


class TaskerMeView(APIView):
    permission_classes = [IsAuthenticated, IsTasker]

    @extend_schema(responses=TaskerProfileDetailSerializer, tags=["taskers"], summary="Get my tasker profile")
    def get(self, request):
        profile = request.user.tasker_profile
        return Response(TaskerProfileDetailSerializer(profile).data)

    @extend_schema(request=TaskerProfileUpdateSerializer, responses=TaskerProfileDetailSerializer, tags=["taskers"], summary="Update my tasker profile")
    def patch(self, request):
        profile = request.user.tasker_profile
        serializer = TaskerProfileUpdateSerializer(
            profile, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(TaskerProfileDetailSerializer(profile).data)


# ── Dev: tasker verification ──────────────────────────────────────────────────

class DevPendingTaskerListView(generics.ListAPIView):
    """List all taskers awaiting verification (not yet approved or rejected)."""
    serializer_class = PendingTaskerSerializer
    permission_classes = [IsDevUser]

    def get_queryset(self):
        return TaskerProfile.objects.filter(
            verified=False, rejected=False
        ).select_related("user").order_by("user__date_joined")


class DevTaskerApproveView(APIView):
    """Approve a pending tasker (set verified=True)."""
    permission_classes = [IsDevUser]

    def post(self, request, pk):
        try:
            profile = TaskerProfile.objects.select_related("user").get(pk=pk)
        except TaskerProfile.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        profile.verified = True
        profile.rejected = False
        profile.rejection_note = ""
        profile.save(update_fields=["verified", "rejected", "rejection_note"])
        return Response(PendingTaskerSerializer(profile).data)


class DevTaskerRejectView(APIView):
    """Reject a pending tasker (set rejected=True with optional note)."""
    permission_classes = [IsDevUser]

    def post(self, request, pk):
        try:
            profile = TaskerProfile.objects.select_related("user").get(pk=pk)
        except TaskerProfile.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        note = request.data.get("note", "")
        profile.verified = False
        profile.rejected = True
        profile.rejection_note = note
        profile.save(update_fields=["verified", "rejected", "rejection_note"])
        return Response(PendingTaskerSerializer(profile).data)


# ── Bookings ──────────────────────────────────────────────────────────────────

# Cancelled bookings drop off the list this long after cancellation.
CANCELLED_RETENTION = timedelta(minutes=5)


def _exclude_stale_cancelled(qs):
    """Hide cancelled bookings whose cancellation happened over 5 minutes ago."""
    cutoff = timezone.now() - CANCELLED_RETENTION
    return qs.exclude(status=Booking.Status.CANCELLED, updated_at__lt=cutoff)


class BookingDetailView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=BookingDetailSerializer, tags=["bookings"], summary="Get a single booking")
    def get(self, request, pk):
        user = request.user
        if user.role == "customer":
            qs = Booking.objects.filter(customer=user)
        else:
            qs = Booking.objects.filter(tasker=user)
        try:
            booking = qs.select_related("customer", "tasker").get(pk=pk)
        except Booking.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(BookingDetailSerializer(booking).data)


class BookingListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=BookingListSerializer(many=True), tags=["bookings"], summary="List my bookings")
    def get(self, request):
        user = request.user
        if user.role == "customer":
            qs = Booking.objects.filter(customer=user)
        else:
            qs = Booking.objects.filter(tasker=user)
        qs = _exclude_stale_cancelled(qs)
        qs = qs.select_related("customer", "tasker").order_by("-created_at")
        return Response(BookingListSerializer(qs, many=True).data)

    @extend_schema(request=BookingCreateSerializer, responses={201: BookingListSerializer}, tags=["bookings"], summary="Create a booking")
    def post(self, request):
        if request.user.role != "customer":
            return Response(
                {"detail": "Only customers can create bookings."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = BookingCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        booking = serializer.save()
        from notifications.tasks import notify_tasker_new_booking
        notify_tasker_new_booking.delay(booking.pk)
        return Response(BookingListSerializer(booking).data, status=status.HTTP_201_CREATED)


class BookingStatusView(APIView):
    permission_classes = [IsAuthenticated, IsBookingParticipant]

    def get_object(self, pk, request):
        try:
            booking = Booking.objects.select_related("customer", "tasker").get(pk=pk)
        except Booking.DoesNotExist:
            return None, Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        self.check_object_permissions(request, booking)
        return booking, None

    @extend_schema(request=BookingStatusSerializer, responses=BookingListSerializer, tags=["bookings"], summary="Update booking status")
    @transaction.atomic
    def patch(self, request, pk):
        booking, err = self.get_object(pk, request)
        if err:
            return err

        serializer = BookingStatusSerializer(
            data=request.data,
            context={"booking": booking, "request": request},
        )
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        booking.status = data["status"]
        if data.get("quoted_price") is not None:
            booking.quoted_price = data["quoted_price"]
        booking.save(update_fields=["status", "quoted_price", "updated_at"])

        # On completion: increment jobs_completed and record cash commission
        if data["status"] == Booking.Status.COMPLETED:
            profile = booking.tasker.tasker_profile
            profile.jobs_completed += 1
            profile.save(update_fields=["jobs_completed"])
            if booking.payment_method == Booking.PaymentMethod.CASH:
                from payments.commission import record_cash_commission
                record_cash_commission(booking)

        from notifications.tasks import notify_party_status_change
        notify_party_status_change.delay(booking.pk, data["status"])

        return Response(BookingListSerializer(booking).data)


class BookingReviewView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    @extend_schema(request=ReviewCreateSerializer, responses={201: ReviewSerializer}, tags=["bookings"], summary="Submit a review for a completed booking")
    @transaction.atomic
    def post(self, request, pk):
        try:
            booking = Booking.objects.select_related("tasker__tasker_profile").get(
                pk=pk, customer=request.user
            )
        except Booking.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        if booking.status != Booking.Status.COMPLETED:
            return Response(
                {"detail": "You can only review a completed booking."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if Review.objects.filter(booking=booking).exists():
            return Response(
                {"detail": "This booking has already been reviewed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ReviewCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = serializer.save(booking=booking)

        # Update tasker rating totals in same transaction
        profile = booking.tasker.tasker_profile
        profile.rating_sum += review.rating
        profile.rating_count += 1
        profile.save(update_fields=["rating_sum", "rating_count"])

        from notifications.tasks import notify_tasker_review_received
        notify_tasker_review_received.delay(booking.pk)

        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)
