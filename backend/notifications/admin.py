from django.contrib import admin

from .models import DeviceToken


@admin.register(DeviceToken)
class DeviceTokenAdmin(admin.ModelAdmin):
    list_display = ("user", "token_short", "is_active", "created_at")
    list_filter = ("is_active",)
    search_fields = ("user__phone", "user__name")
    readonly_fields = ("created_at", "updated_at")

    @admin.display(description="Token")
    def token_short(self, obj):
        return obj.token[:30] + "…"
