from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .models import Booking, Review, TaskerProfile

# ── Review ────────────────────────────────────────────────────────────────────


class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ("id", "rating", "comment", "created_at")
        read_only_fields = ("id", "created_at")


class ReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ("rating", "comment")

    def validate_rating(self, value):
        if not (1 <= value <= 5):
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value


# ── TaskerProfile ─────────────────────────────────────────────────────────────


class TaskerProfileListSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.name", read_only=True)
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    rating_average = serializers.FloatField(read_only=True)

    class Meta:
        model = TaskerProfile
        fields = (
            "id", "user_id", "name", "trade", "area",
            "price_min", "price_max", "verified",
            "rating_average", "rating_count", "jobs_completed",
        )


class TaskerProfileDetailSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.name", read_only=True)
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    rating_average = serializers.FloatField(read_only=True)
    latest_reviews = serializers.SerializerMethodField()

    class Meta:
        model = TaskerProfile
        fields = (
            "id", "user_id", "name", "trade", "bio", "area",
            "price_min", "price_max", "verified",
            "rating_average", "rating_count", "jobs_completed",
            "latest_reviews",
        )

    @extend_schema_field(ReviewSerializer(many=True))
    def get_latest_reviews(self, obj):
        reviews = Review.objects.filter(
            booking__tasker=obj.user
        ).order_by("-created_at")[:10]
        return ReviewSerializer(reviews, many=True).data


class TaskerProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TaskerProfile
        fields = ("bio", "area", "price_min", "price_max")

    def validate(self, attrs):
        instance = self.instance
        price_min = attrs.get("price_min", instance.price_min if instance else None)
        price_max = attrs.get("price_max", instance.price_max if instance else None)
        if price_min is not None and price_max is not None and price_max < price_min:
            raise serializers.ValidationError({"price_max": "price_max must be >= price_min."})
        return attrs


# ── Dev: pending tasker review ────────────────────────────────────────────────


class PendingTaskerSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.name", read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)
    user_id = serializers.IntegerField(source="user.id", read_only=True)

    class Meta:
        model = TaskerProfile
        fields = (
            "id", "user_id", "name", "phone", "trade", "bio", "area",
            "price_min", "price_max", "rejected", "rejection_note",
        )


# ── Booking ───────────────────────────────────────────────────────────────────


class BookingCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        fields = ("tasker", "description", "address", "payment_method")

    def validate_tasker(self, tasker_user):
        if tasker_user.role != "tasker":
            raise serializers.ValidationError("The specified user is not a tasker.")
        if not hasattr(tasker_user, "tasker_profile") or not tasker_user.tasker_profile.verified:
            raise serializers.ValidationError("This tasker is not yet verified.")
        return tasker_user

    def create(self, validated_data):
        tasker_user = validated_data["tasker"]
        validated_data["trade"] = tasker_user.tasker_profile.trade
        validated_data["customer"] = self.context["request"].user
        return super().create(validated_data)


class BookingListSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.name", read_only=True)
    tasker_name = serializers.CharField(source="tasker.name", read_only=True)
    tasker_id = serializers.SerializerMethodField()

    def get_tasker_id(self, obj) -> int | None:
        try:
            return obj.tasker.tasker_profile.id
        except Exception:
            return None

    class Meta:
        model = Booking
        fields = (
            "id", "customer_name", "tasker_name", "tasker_id", "trade",
            "description", "address", "status", "payment_method",
            "payment_status", "quoted_price",
            "created_at", "updated_at",
        )


BookingDetailSerializer = BookingListSerializer


class BookingStatusSerializer(serializers.Serializer):
    """Handles PATCH /api/bookings/{id}/status/"""

    status = serializers.ChoiceField(choices=Booking.Status.choices)
    quoted_price = serializers.IntegerField(min_value=0, required=False)

    # Valid transitions: {current_status: [allowed_next_statuses]}
    TASKER_TRANSITIONS = {
        Booking.Status.REQUESTED: [Booking.Status.CONFIRMED],
        Booking.Status.CONFIRMED: [Booking.Status.IN_PROGRESS],
        Booking.Status.IN_PROGRESS: [Booking.Status.COMPLETED],
    }
    CANCEL_FROM = {Booking.Status.REQUESTED, Booking.Status.CONFIRMED}

    def validate(self, attrs):
        booking = self.context["booking"]
        user = self.context["request"].user
        new_status = attrs["status"]
        current = booking.status

        if new_status == Booking.Status.CANCELLED:
            if current not in self.CANCEL_FROM:
                raise serializers.ValidationError(
                    f"Cannot cancel a booking in '{current}' status."
                )
            return attrs

        # Only the assigned tasker may advance status
        if user != booking.tasker:
            raise serializers.ValidationError(
                "Only the assigned tasker can advance booking status."
            )

        allowed = self.TASKER_TRANSITIONS.get(current, [])
        if new_status not in allowed:
            raise serializers.ValidationError(
                f"Cannot transition from '{current}' to '{new_status}'."
            )

        if new_status == Booking.Status.CONFIRMED and not attrs.get("quoted_price"):
            raise serializers.ValidationError(
                {"quoted_price": "quoted_price is required when confirming a booking."}
            )

        return attrs
