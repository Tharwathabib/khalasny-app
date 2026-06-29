from django.contrib import admin

from .models import LedgerEntry


@admin.register(LedgerEntry)
class LedgerEntryAdmin(admin.ModelAdmin):
    list_display = ("id", "tasker", "entry_type", "amount_egp", "booking", "created_at")
    list_filter = ("entry_type", "created_at")
    search_fields = ("tasker__phone", "tasker__name")
    readonly_fields = ("created_at",)
