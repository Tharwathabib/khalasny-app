import re

from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

EGYPTIAN_PHONE_RE = re.compile(r"^01[0125][0-9]{8}$")


def validate_egyptian_phone(value):
    if not EGYPTIAN_PHONE_RE.match(value):
        raise ValidationError("Enter a valid Egyptian mobile number (e.g. 01012345678).")


class UserManager(BaseUserManager):
    def _create(self, phone, password, **extra):
        if not phone:
            raise ValueError("Phone number is required.")
        user = self.model(phone=phone, **extra)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, phone, password=None, **extra):
        extra.setdefault("is_staff", False)
        extra.setdefault("is_superuser", False)
        return self._create(phone, password, **extra)

    def create_superuser(self, phone, password=None, **extra):
        extra.setdefault("is_staff", True)
        extra.setdefault("is_superuser", True)
        if not extra["is_staff"]:
            raise ValueError("Superuser must have is_staff=True.")
        if not extra["is_superuser"]:
            raise ValueError("Superuser must have is_superuser=True.")
        return self._create(phone, password, **extra)


class User(AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        CUSTOMER = "customer", "Customer"
        TASKER = "tasker", "Tasker"

    phone = models.CharField(
        max_length=11, unique=True, validators=[validate_egyptian_phone]
    )
    name = models.CharField(max_length=150)
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.CUSTOMER)
    is_phone_verified = models.BooleanField(default=False)
    is_dev = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = "phone"
    REQUIRED_FIELDS = ["name"]

    class Meta:
        verbose_name = "User"
        verbose_name_plural = "Users"

    def __str__(self):
        return f"{self.name} ({self.phone})"


class OTP(models.Model):
    MAX_ATTEMPTS = 5

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="otps")
    code = models.CharField(max_length=6)
    expires_at = models.DateTimeField()
    consumed = models.BooleanField(default=False)
    attempts = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "OTP"
        verbose_name_plural = "OTPs"
        indexes = [models.Index(fields=["user", "consumed"])]

    def __str__(self):
        return f"OTP for {self.user.phone} (consumed={self.consumed})"

    @property
    def is_valid(self):
        return (
            not self.consumed
            and self.attempts < self.MAX_ATTEMPTS
            and timezone.now() < self.expires_at
        )
