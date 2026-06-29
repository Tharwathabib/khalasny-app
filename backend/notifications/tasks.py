import logging

from celery import shared_task
from django.conf import settings

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def notify_tasker_new_booking(self, booking_id: int) -> None:
    """Notify tasker of a new booking request. Falls back to SMS if no push token."""
    from accounts.sms import send_sms
    from marketplace.models import Booking

    from .push import send_push

    try:
        booking = Booking.objects.select_related("customer", "tasker").get(pk=booking_id)
    except Booking.DoesNotExist:
        logger.warning("notify_tasker_new_booking: booking #%s not found", booking_id)
        return

    title = "New booking request"
    body = f"{booking.customer.name} needs {booking.get_trade_display()} — {booking.address}"

    pushed = send_push(booking.tasker, title, body, data={"booking_id": booking_id})

    if not pushed:
        # SMS fallback: tasker has no active push token
        message = (
            f"Khalasny: New job request from {booking.customer.name} "
            f"({booking.get_trade_display()}, {booking.address}). "
            f"Open the app to respond. Booking #{booking_id}."
        )
        send_sms(booking.tasker.phone, message)
        logger.info("SMS fallback sent to tasker %s for booking #%s", booking.tasker.phone, booking_id)

    # Schedule the no-response timeout
    timeout_minutes = getattr(settings, "TASKER_RESPONSE_TIMEOUT_MINUTES", 30)
    tasker_no_response_timeout.apply_async(
        args=[booking_id],
        countdown=timeout_minutes * 60,
    )


@shared_task
def notify_party_status_change(booking_id: int, new_status: str) -> None:
    """Notify the other party when booking status changes."""
    from marketplace.models import Booking

    from .push import send_push

    try:
        booking = Booking.objects.select_related("customer", "tasker").get(pk=booking_id)
    except Booking.DoesNotExist:
        return

    status_labels = {
        "confirmed": ("Booking confirmed", f"Your {booking.get_trade_display()} booking has been confirmed."),
        "in_progress": ("Job started", f"{booking.tasker.name} has started the job."),
        "completed": ("Job completed", "Your job is complete. Rate your experience!"),
        "cancelled": ("Booking cancelled", f"Booking #{booking_id} has been cancelled."),
    }
    if new_status not in status_labels:
        return

    title, body = status_labels[new_status]

    # Notify the other party (not the one who changed the status)
    # Tasker advances status → notify customer; customer cancels → notify tasker
    if new_status in ("confirmed", "in_progress", "completed"):
        send_push(booking.customer, title, body, data={"booking_id": booking_id})
    elif new_status == "cancelled":
        send_push(booking.tasker, title, body, data={"booking_id": booking_id})
        send_push(booking.customer, title, body, data={"booking_id": booking_id})


@shared_task
def notify_tasker_review_received(booking_id: int) -> None:
    """Notify tasker when they receive a review."""
    from marketplace.models import Review

    from .push import send_push

    try:
        review = Review.objects.select_related("booking__tasker").get(booking_id=booking_id)
    except Review.DoesNotExist:
        return

    send_push(
        review.booking.tasker,
        title="New review",
        body=f"You received a {review.rating}★ review. Keep it up!",
        data={"booking_id": booking_id},
    )


@shared_task
def tasker_no_response_timeout(booking_id: int) -> None:
    """
    If the booking is still REQUESTED after the timeout window, notify the
    customer that they can pick a different tasker.
    """
    from marketplace.models import Booking

    from .push import send_push

    try:
        booking = Booking.objects.select_related("customer", "tasker").get(pk=booking_id)
    except Booking.DoesNotExist:
        return

    if booking.status != Booking.Status.REQUESTED:
        return  # Tasker already responded — nothing to do

    send_push(
        booking.customer,
        title="No response yet",
        body=(
            f"{booking.tasker.name} hasn't responded to your booking yet. "
            "You can cancel and pick another tasker."
        ),
        data={"booking_id": booking_id},
    )
    logger.info("No-response timeout fired for booking #%s", booking_id)
