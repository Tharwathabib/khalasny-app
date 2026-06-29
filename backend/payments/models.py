from django.conf import settings
from django.db import models

from marketplace.models import Booking


class LedgerEntry(models.Model):
    class EntryType(models.TextChoices):
        ONLINE_COMMISSION = "online_commission", "Online Commission"
        CASH_COMMISSION = "cash_commission", "Cash Commission"

    tasker = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="ledger_entries",
    )
    booking = models.ForeignKey(
        Booking,
        on_delete=models.PROTECT,
        related_name="ledger_entries",
        null=True,
        blank=True,
    )
    entry_type = models.CharField(max_length=30, choices=EntryType.choices)
    amount_egp = models.PositiveIntegerField(help_text="Commission amount owed in EGP")
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Ledger Entry"
        verbose_name_plural = "Ledger Entries"
        indexes = [models.Index(fields=["tasker", "created_at"])]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_entry_type_display()} — {self.tasker} — {self.amount_egp} EGP"
