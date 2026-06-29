from django.contrib.auth import authenticate
from rest_framework import serializers

from marketplace.models import TaskerProfile

from .models import User


class TaskerProfileInlineSerializer(serializers.Serializer):
    trade = serializers.ChoiceField(choices=TaskerProfile.Trade.choices)
    bio = serializers.CharField(required=False, allow_blank=True, default="")
    area = serializers.CharField(required=False, allow_blank=True, default="")
    price_min = serializers.IntegerField(min_value=0)
    price_max = serializers.IntegerField(min_value=0)


class SignupSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=11)
    name = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(choices=User.Role.choices, default=User.Role.CUSTOMER)
    tasker_profile = TaskerProfileInlineSerializer(required=False)

    def validate_phone(self, value):
        from django.core.exceptions import ValidationError as DjangoValidationError

        from .models import validate_egyptian_phone
        try:
            validate_egyptian_phone(value)
        except DjangoValidationError as e:
            raise serializers.ValidationError(e.message)
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("A user with this phone already exists.")
        return value

    def validate(self, attrs):
        if attrs.get("role") == User.Role.TASKER:
            if not attrs.get("tasker_profile"):
                raise serializers.ValidationError(
                    {"tasker_profile": "Tasker profile is required when role is tasker."}
                )
            tp = attrs["tasker_profile"]
            if tp["price_max"] < tp["price_min"]:
                raise serializers.ValidationError(
                    {"tasker_profile": {"price_max": "price_max must be >= price_min."}}
                )
        return attrs


class VerifyOTPSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=11)
    code = serializers.CharField(max_length=6, min_length=6)


class LoginSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=11)
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            phone=attrs["phone"],
            password=attrs["password"],
        )
        if user is None:
            raise serializers.ValidationError(
                "Invalid credentials.", code="authorization"
            )
        attrs["user"] = user
        return attrs
