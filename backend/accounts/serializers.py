import re

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

USERNAME_REGEX = re.compile(r"^[a-zA-Z0-9_-]{3,30}$")


class RegisterSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=30)
    password = serializers.CharField(write_only=True, min_length=8, max_length=128)

    def validate_username(self, value: str) -> str:
        trimmed = value.strip()
        if not USERNAME_REGEX.match(trimmed):
            raise serializers.ValidationError(
                "Username must be 3-30 characters and contain only letters, digits, '_' or '-'."
            )
        if User.objects.filter(username__iexact=trimmed).exists():
            raise serializers.ValidationError("This username is already taken.")
        return trimmed

    def validate_password(self, value: str) -> str:
        try:
            validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages)) from exc
        return value


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True)


def serialize_user(user: User) -> dict:
    return {"id": user.id, "username": user.username}
