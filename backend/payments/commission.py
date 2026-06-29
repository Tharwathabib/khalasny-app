"""
Commission recording and suspension logic.

Called after a booking is paid (online) or completed (cash).
All writes happen inside the caller's transaction.
"""

import logging

from django.conf import settings
from django.db.models import Sum

from marketplace.models import Booking, TaskerProfile

from .models import LedgerEntry

logger = logging.getLogger(__name__)


def _commission_amount(quoted_price: int) -> int:
    pct = getattr(settings, "COMMISSION_PERCENT", 17)
    return max(1, round(quoted_price * pct / 100))


def record_online_commission(booking: Booking) -> LedgerEntry:
    """Called after Paymob webhook confirms payment."""
    amount = _commission_amount(booking.quoted_price or 0)
    entry = LedgerEntry.objects.create(
        tasker=booking.tasker,
        booking=booking,
        entry_type=LedgerEntry.EntryType.ONLINE_COMMISSION,
        amount_egp=amount,
        description=f"Platform commission ({settings.COMMISSION_PERCENT}%) on booking #{booking.pk}",
    )
    logger.info("Online commission recorded: booking #%s, %s EGP", booking.pk, amount)
    _check_suspension(booking.tasker)
    return entry


def record_cash_commission(booking: Booking) -> LedgerEntry:
    """Called when a cash booking reaches completed status."""
    amount = _commission_amount(booking.quoted_price or 0)
    entry = LedgerEntry.objects.create(
        tasker=booking.tasker,
        booking=booking,
        entry_type=LedgerEntry.EntryType.CASH_COMMISSION,
        amount_egp=amount,
        description=f"Cash commission ({settings.COMMISSION_PERCENT}%) owed on booking #{booking.pk}",
    )
    logger.info("Cash commission debited: booking #%s, %s EGP", booking.pk, amount)
    _check_suspension(booking.tasker)
    return entry


def _check_suspension(tasker) -> None:
    """Suspend (un-verify) tasker if total unpaid commission exceeds threshold."""
    threshold = getattr(settings, "COMMISSION_SUSPENSION_THRESHOLD_EGP", 500)
    total_owed = (
        LedgerEntry.objects.filter(
            tasker=tasker,
            entry_type=LedgerEntry.EntryType.CASH_COMMISSION,
        ).aggregate(total=Sum("amount_egp"))["total"]
        or 0
    )
    if total_owed > threshold:
        TaskerProfile.objects.filter(user=tasker).update(verified=False)
        logger.warning(
            "Tasker %s suspended: cash commission owed %s EGP exceeds threshold %s EGP",
            tasker.phone, total_owed, threshold,
        )
