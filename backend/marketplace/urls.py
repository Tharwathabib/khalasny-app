from django.urls import path

from .views import (
    BookingListCreateView,
    BookingReviewView,
    BookingStatusView,
    TaskerDetailView,
    TaskerListView,
    TaskerMeView,
)

urlpatterns = [
    path("taskers/", TaskerListView.as_view(), name="tasker-list"),
    path("taskers/me/", TaskerMeView.as_view(), name="tasker-me"),
    path("taskers/<int:pk>/", TaskerDetailView.as_view(), name="tasker-detail"),
    path("bookings/", BookingListCreateView.as_view(), name="booking-list-create"),
    path("bookings/<int:pk>/status/", BookingStatusView.as_view(), name="booking-status"),
    path("bookings/<int:pk>/review/", BookingReviewView.as_view(), name="booking-review"),
]
