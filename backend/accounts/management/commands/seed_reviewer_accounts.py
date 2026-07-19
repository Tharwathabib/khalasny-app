"""
Creates demo reviewer accounts for App Store / Play Store review.
Run once in production after first deploy. The password is read from the
REVIEWER_ACCOUNT_PASSWORD environment variable (never hardcoded):
  REVIEWER_ACCOUNT_PASSWORD='...' python manage.py seed_reviewer_accounts
It can also be passed explicitly with --password.
"""

import os

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import OTP, User
from marketplace.models import TaskerProfile


class Command(BaseCommand):
    help = "Create demo customer + tasker accounts for app store reviewers"

    CUSTOMER_PHONE = "01099999001"

    TASKERS = [
        ("01099999002", "Demo Plumber", TaskerProfile.Trade.PLUMBING, 100, 500),
        ("01099999003", "Demo Electrician", TaskerProfile.Trade.ELECTRICAL, 150, 600),
        ("01099999004", "Demo Carpenter", TaskerProfile.Trade.CARPENTRY, 200, 800),
        ("01099999005", "Demo Cleaner", TaskerProfile.Trade.CLEANING, 80, 300),
    ]

    def add_arguments(self, parser):
        parser.add_argument(
            "--password",
            default=os.environ.get("REVIEWER_ACCOUNT_PASSWORD"),
            help="Password for the demo accounts (defaults to $REVIEWER_ACCOUNT_PASSWORD)",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        password = options["password"]
        if not password:
            raise CommandError(
                "No password provided. Set REVIEWER_ACCOUNT_PASSWORD or pass --password."
            )
        self._password = password

        self._create_customer()
        for phone, name, trade, price_min, price_max in self.TASKERS:
            self._create_tasker(phone, name, trade, price_min, price_max)
        self.stdout.write(self.style.SUCCESS("\n✓ Reviewer accounts ready"))
        self.stdout.write(f"\n  Customer  phone={self.CUSTOMER_PHONE}")
        for phone, name, *_ in self.TASKERS:
            self.stdout.write(f"  {name:<20} phone={phone}")
        self.stdout.write("")

    def _create_customer(self):
        if User.objects.filter(phone=self.CUSTOMER_PHONE).exists():
            self.stdout.write(f"  Customer {self.CUSTOMER_PHONE} already exists — skipping")
            return
        user = User.objects.create_user(
            phone=self.CUSTOMER_PHONE,
            password=self._password,
            name="Demo Customer",
            role=User.Role.CUSTOMER,
        )
        user.is_phone_verified = True
        user.save(update_fields=["is_phone_verified"])
        self.stdout.write(f"  Created customer {self.CUSTOMER_PHONE}")

    def _create_tasker(self, phone, name, trade, price_min, price_max):
        if User.objects.filter(phone=phone).exists():
            self.stdout.write(f"  {name} {phone} already exists — skipping")
            return
        user = User.objects.create_user(
            phone=phone,
            password=self._password,
            name=name,
            role=User.Role.TASKER,
        )
        user.is_phone_verified = True
        user.save(update_fields=["is_phone_verified"])
        TaskerProfile.objects.create(
            user=user,
            trade=trade,
            bio="Demo tasker account for app store review.",
            area="Cairo",
            price_min=price_min,
            price_max=price_max,
            verified=True,
        )
        self.stdout.write(f"  Created {name} {phone}")
