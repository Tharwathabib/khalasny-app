from django.contrib import admin

from .models import Booking, Review, TaskerProfile


@admin.register(TaskerProfile)
class TaskerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "trade", "area", "price_min", "price_max", "verified", "rating_average", "jobs_completed")
    list_filter = ("trade", "verified")
    search_fields = ("user__name", "user__phone", "area")
    readonly_fields = ("rating_sum", "rating_count", "jobs_completed")


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("id", "customer_name", "tasker_name", "trade", "status", "payment_method", "quoted_price", "created_at")
    list_filter = ("status", "trade", "payment_method", "created_at")
    search_fields = ("customer__name", "customer__phone", "tasker__name", "tasker__phone")
    readonly_fields = ("created_at", "updated_at")

    @admin.display(description="Customer")
    def customer_name(self, obj):
        return str(obj.customer)

    @admin.display(description="Tasker")
    def tasker_name(self, obj):
        return str(obj.tasker)


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("id", "booking", "rating", "created_at")
    list_filter = ("rating", "created_at")
    search_fields = ("booking__customer__name", "booking__tasker__name")
    readonly_fields = ("created_at",)
