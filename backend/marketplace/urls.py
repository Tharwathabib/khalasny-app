from django.urls import path

from .views import (
    BookingDetailView,
    BookingListCreateView,
    BookingReviewView,
    BookingStatusView,
    DevPendingTaskerListView,
    DevTaskerApproveView,
    DevTaskerRejectView,
    TaskerDetailView,
    TaskerListView,
    TaskerMeView,
)

urlpatterns = [
    path("taskers/", TaskerListView.as_view(), name="tasker-list"),
    path("taskers/me/", TaskerMeView.as_view(), name="tasker-me"),
    path("taskers/<int:pk>/", TaskerDetailView.as_view(), name="tasker-detail"),
    path("bookings/", BookingListCreateView.as_view(), name="booking-list-create"),
    path("bookings/<int:pk>/", BookingDetailView.as_view(), name="booking-detail"),
    path("bookings/<int:pk>/status/", BookingStatusView.as_view(), name="booking-status"),
    path("bookings/<int:pk>/review/", BookingReviewView.as_view(), name="booking-review"),
    # Dev-only
    path("dev/taskers/pending/", DevPendingTaskerListView.as_view(), name="dev-taskers-pending"),
    path("dev/taskers/<int:pk>/approve/", DevTaskerApproveView.as_view(), name="dev-tasker-approve"),
    path("dev/taskers/<int:pk>/reject/", DevTaskerRejectView.as_view(), name="dev-tasker-reject"),
]
