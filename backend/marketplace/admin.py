from django.contrib import admin, messages
from django.contrib.admin.models import CHANGE, LogEntry
from django.contrib.contenttypes.models import ContentType

from .models import Booking, Review, TaskerProfile

# ── TaskerProfile — verification queue ───────────────────────────────────────

class UnverifiedFilter(admin.SimpleListFilter):
    title = "verification status"
    parameter_name = "verification"

    def lookups(self, request, model_admin):
        return (
            ("pending", "Pending verification"),
            ("verified", "Verified"),
        )

    def queryset(self, request, queryset):
        if self.value() == "pending":
            return queryset.filter(verified=False)
        if self.value() == "verified":
            return queryset.filter(verified=True)
        return queryset


@admin.register(TaskerProfile)
class TaskerProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user", "trade", "area", "price_min", "price_max",
        "verification_badge", "rating_average", "jobs_completed",
    )
    list_filter = (UnverifiedFilter, "trade")
    search_fields = ("user__name", "user__phone", "area")
    readonly_fields = ("rating_sum", "rating_count", "jobs_completed")
    actions = ["mark_verified", "mark_unverified"]

    fieldsets = (
        (None, {"fields": ("user", "trade", "bio", "area", "price_min", "price_max")}),
        ("Verification", {"fields": ("verified", "documents_note")}),
        ("Stats (read-only)", {"fields": ("rating_sum", "rating_count", "jobs_completed")}),
    )

    @admin.display(description="Verified", boolean=True)
    def verification_badge(self, obj):
        return obj.verified

    @admin.action(description="Mark selected taskers as verified")
    def mark_verified(self, request, queryset):
        updated = queryset.update(verified=True)
        ct = ContentType.objects.get_for_model(TaskerProfile)
        for obj in queryset:
            LogEntry.objects.log_action(
                user_id=request.user.pk,
                content_type_id=ct.pk,
                object_id=obj.pk,
                object_repr=str(obj),
                action_flag=CHANGE,
                change_message="Marked as verified via admin action.",
            )
        self.message_user(request, f"{updated} tasker(s) verified.", messages.SUCCESS)

    @admin.action(description="Mark selected taskers as unverified")
    def mark_unverified(self, request, queryset):
        updated = queryset.update(verified=False)
        ct = ContentType.objects.get_for_model(TaskerProfile)
        for obj in queryset:
            LogEntry.objects.log_action(
                user_id=request.user.pk,
                content_type_id=ct.pk,
                object_id=obj.pk,
                object_repr=str(obj),
                action_flag=CHANGE,
                change_message="Marked as unverified via admin action.",
            )
        self.message_user(request, f"{updated} tasker(s) unverified.", messages.WARNING)


# ── Booking — operations console ─────────────────────────────────────────────

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        "id", "customer_name", "tasker_name", "trade",
        "status", "payment_method", "quoted_price",
        "dispute_flag", "created_at",
    )
    list_filter = ("status", "trade", "payment_method", "is_disputed", "created_at")
    search_fields = ("customer__name", "customer__phone", "tasker__name", "tasker__phone")
    readonly_fields = ("customer_name", "tasker_name", "created_at", "updated_at")
    actions = ["flag_dispute"]

    fieldsets = (
        (None, {"fields": ("customer_name", "tasker_name", "trade", "description", "address")}),
        ("Status & Payment", {"fields": ("status", "payment_method", "quoted_price")}),
        ("Dispute", {"fields": ("is_disputed", "dispute_note")}),
        ("Timestamps", {"fields": ("created_at", "updated_at")}),
    )

    @admin.display(description="Customer")
    def customer_name(self, obj):
        return str(obj.customer)

    @admin.display(description="Tasker")
    def tasker_name(self, obj):
        return str(obj.tasker)

    @admin.display(description="Disputed", boolean=True)
    def dispute_flag(self, obj):
        return obj.is_disputed

    @admin.action(description="Cancel & flag selected bookings for dispute")
    def flag_dispute(self, request, queryset):
        note = "Flagged for dispute by ops via admin action."
        updated = queryset.update(
            status=Booking.Status.CANCELLED,
            is_disputed=True,
            dispute_note=note,
        )
        ct = ContentType.objects.get_for_model(Booking)
        for obj in queryset:
            LogEntry.objects.log_action(
                user_id=request.user.pk,
                content_type_id=ct.pk,
                object_id=obj.pk,
                object_repr=str(obj),
                action_flag=CHANGE,
                change_message="Cancelled and flagged for dispute via admin action.",
            )
        self.message_user(
            request,
            f"{updated} booking(s) cancelled and flagged for dispute.",
            messages.WARNING,
        )


# ── Review ────────────────────────────────────────────────────────────────────

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("id", "booking", "rating", "created_at")
    list_filter = ("rating", "created_at")
    search_fields = ("booking__customer__name", "booking__tasker__name")
    readonly_fields = ("created_at",)
