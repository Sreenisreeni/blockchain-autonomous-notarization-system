import re
from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User


class RegisterSerializer(serializers.ModelSerializer):
    password   = serializers.CharField(write_only=True, min_length=8)
    eid_number = serializers.CharField(required=True)

    class Meta:
        model  = User
        fields = ['email', 'full_name', 'phone', 'eid_number', 'password']

    # ── Full Name ────────────────────────────────────────────────────
    def validate_full_name(self, value):
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError(
                'Full name must be at least 3 characters')
        if not re.match(r'^[A-Za-z\s]+$', value):
            raise serializers.ValidationError(
                'Full name should contain only letters and spaces')
        return value

    # ── Phone Number ─────────────────────────────────────────────────
    def validate_phone(self, value):
        if not value:
            return value  # phone is optional
        cleaned = value.replace(' ', '').replace('-', '').replace('+91', '')
        if not cleaned.isdigit():
            raise serializers.ValidationError(
                'Phone number must contain only digits')
        if len(cleaned) != 10:
            raise serializers.ValidationError(
                'Phone number must be exactly 10 digits')
        if cleaned[0] not in ('6', '7', '8', '9'):
            raise serializers.ValidationError(
                'Phone number must start with 6, 7, 8, or 9')
        return value

    # ── eID Number ───────────────────────────────────────────────────
    def validate_eid_number(self, value):
        cleaned = value.replace(' ', '').replace('-', '')
        if not cleaned.isdigit():
            raise serializers.ValidationError(
                'eID number must contain only digits')
        if len(cleaned) != 12:
            raise serializers.ValidationError(
                'eID number must be exactly 12 digits')
        if User.objects.filter(eid_number=cleaned).exists():
            raise serializers.ValidationError(
                'This eID number is already registered to another account')
        return cleaned

    # ── Password ─────────────────────────────────────────────────────
    def validate_password(self, value):
        if len(value) < 8:
            raise serializers.ValidationError(
                'Password must be at least 8 characters')
        if not re.search(r'[A-Za-z]', value):
            raise serializers.ValidationError(
                'Password must contain at least one letter')
        if not re.search(r'[0-9]', value):
            raise serializers.ValidationError(
                'Password must contain at least one number')
        return value

    # ── Create user ──────────────────────────────────────────────────
    def create(self, validated_data):
        user = User.objects.create_user(
            email      = validated_data['email'],
            password   = validated_data['password'],
            full_name  = validated_data['full_name'],
            phone      = validated_data.get('phone', ''),
            eid_number = validated_data['eid_number'],
        )
        from .services import simulate_eid_verification
        simulate_eid_verification(user)
        return user


class LoginSerializer(serializers.Serializer):
    email    = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, data):
        user = authenticate(email=data['email'], password=data['password'])
        if not user:
            raise serializers.ValidationError('Invalid credentials')
        if not user.is_active:
            raise serializers.ValidationError('Account is inactive')
        data['user'] = user
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = [
            'id', 'email', 'full_name', 'phone',
            'eid_number', 'eid_verified', 'eid_verified_at',
            'wallet_address', 'did', 'is_staff', 'created_at'
        ]
        read_only_fields = [
            'id', 'eid_verified', 'eid_verified_at',
            'did', 'created_at'
        ]