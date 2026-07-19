from rest_framework.permissions import BasePermission


class IsTasker(BasePermission):
    message = "Only taskers can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "tasker")


class IsCustomer(BasePermission):
    message = "Only customers can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "customer")


class IsDevUser(BasePermission):
    message = "Dev account required."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_dev)


class IsBookingParticipant(BasePermission):
    """Booking is visible only to the customer or tasker involved."""

    message = "You are not a participant of this booking."

    def has_object_permission(self, request, view, obj):
        return request.user in (obj.customer, obj.tasker)
