"""
Creates the two founder dev accounts.

Usage:
  python manage.py create_dev_accounts \
      --phone1 01XXXXXXXXX --phone2 01XXXXXXXXX --password YourPassword
"""

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import User


class Command(BaseCommand):
    help = "Create the two founder dev accounts (is_dev=True)"

    def add_arguments(self, parser):
        parser.add_argument("--phone1", required=True, help="Your phone number")
        parser.add_argument("--phone2", required=True, help="Cofounder's phone number")
        parser.add_argument("--password", required=True, help="Shared password for both accounts")

    @transaction.atomic
    def handle(self, *args, **options):
        phone1 = options["phone1"]
        phone2 = options["phone2"]
        password = options["password"]

        if phone1 == phone2:
            raise CommandError("--phone1 and --phone2 must be different.")

        self._create(phone1, "Founder 1", password)
        self._create(phone2, "Founder 2", password)

        self.stdout.write(self.style.SUCCESS("\n✓ Dev accounts ready"))
        self.stdout.write(f"\n  {phone1}  password={password}")
        self.stdout.write(f"  {phone2}  password={password}\n")

    def _create(self, phone, default_name, password):
        if User.objects.filter(phone=phone).exists():
            user = User.objects.get(phone=phone)
            if not user.is_dev:
                user.is_dev = True
                user.save(update_fields=["is_dev"])
                self.stdout.write(f"  Upgraded {phone} to dev account")
            else:
                self.stdout.write(f"  {phone} already a dev account — skipping")
            return

        user = User.objects.create_user(
            phone=phone,
            password=password,
            name=default_name,
            role=User.Role.CUSTOMER,
            is_dev=True,
        )
        user.is_phone_verified = True
        user.save(update_fields=["is_phone_verified"])
        self.stdout.write(f"  Created dev account {phone}")
