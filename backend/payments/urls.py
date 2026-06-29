from django.urls import path

from .views import InitiatePaymentView, WalletView, paymob_webhook

urlpatterns = [
    path("bookings/<int:pk>/pay/", InitiatePaymentView.as_view(), name="payment-initiate"),
    path("payments/webhook/", paymob_webhook, name="paymob-webhook"),
    path("wallet/", WalletView.as_view(), name="wallet"),
]
