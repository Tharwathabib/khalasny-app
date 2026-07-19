from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class TaskerProfile(models.Model):
    class Trade(models.TextChoices):
        PLUMBING = "plumbing", "Plumbing"
        CARPENTRY = "carpentry", "Carpentry"
        CLEANING = "cleaning", "Cleaning"
        ELECTRICAL = "electrical", "Electrical"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="tasker_profile",
    )
    trade = models.CharField(max_length=20, choices=Trade.choices)
    bio = models.TextField(blank=True)
    area = models.CharField(max_length=100, blank=True)
    price_min = models.PositiveIntegerField(help_text="Minimum price in EGP")
    price_max = models.PositiveIntegerField(help_text="Maximum price in EGP")
    verified = models.BooleanField(default=False)
    rejected = models.BooleanField(default=False)
    rejection_note = models.TextField(blank=True)
    documents_note = models.TextField(blank=True, help_text="Ops note on submitted documents")
    rating_sum = models.PositiveIntegerField(default=0)
    rating_count = models.PositiveIntegerField(default=0)
    jobs_completed = models.PositiveIntegerField(default=0)

    class Meta:
        verbose_name = "Tasker Profile"
        verbose_name_plural = "Tasker Profiles"

    def __str__(self):
        return f"{self.user.name} — {self.get_trade_display()}"

    @property
    def rating_average(self) -> float:
        if self.rating_count == 0:
            return 0.0
        return round(self.rating_sum / self.rating_count, 2)


class Booking(models.Model):
    class Status(models.TextChoices):
        REQUESTED = "requested", "Requested"
        CONFIRMED = "confirmed", "Confirmed"
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"

    class PaymentMethod(models.TextChoices):
        CASH = "cash", "Cash"
        ONLINE = "online", "Online"

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="bookings_as_customer",
    )
    tasker = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="bookings_as_tasker",
    )
    trade = models.CharField(max_length=20, choices=TaskerProfile.Trade.choices)
    description = models.TextField()
    address = models.TextField()
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.REQUESTED
    )
    payment_method = models.CharField(max_length=10, choices=PaymentMethod.choices)
    quoted_price = models.PositiveIntegerField(null=True, blank=True, help_text="Price in EGP")

    class PaymentStatus(models.TextChoices):
        NOT_REQUIRED = "not_required", "Not Required"
        PENDING = "pending", "Pending"
        PAID = "paid", "Paid"

    payment_status = models.CharField(
        max_length=20,
        choices=PaymentStatus.choices,
        default=PaymentStatus.NOT_REQUIRED,
    )
    paymob_order_id = models.CharField(max_length=100, blank=True)

    is_disputed = models.BooleanField(default=False)
    dispute_note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Booking"
        verbose_name_plural = "Bookings"
        indexes = [
            models.Index(fields=["customer"]),
            models.Index(fields=["tasker"]),
            models.Index(fields=["status"]),
        ]

    def __str__(self):
        return f"Booking #{self.pk} — {self.customer} → {self.tasker} [{self.status}]"


class Review(models.Model):
    booking = models.OneToOneField(
        Booking,
        on_delete=models.PROTECT,
        related_name="review",
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Review"
        verbose_name_plural = "Reviews"

    def __str__(self):
        return f"Review for Booking #{self.booking_id} — {self.rating}★"
