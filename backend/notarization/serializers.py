from rest_framework import serializers
from .models import NotarizationRecord, VerificationLog


class NotarizationRecordSerializer(serializers.ModelSerializer):
    document_name     = serializers.SerializerMethodField()
    notarized_by_name = serializers.SerializerMethodField()

    class Meta:
        model  = NotarizationRecord
        fields = [
            'id', 'document', 'document_name',
            'notarized_by', 'notarized_by_name',
            'tx_hash', 'block_number', 'block_hash',
            'gas_used', 'wallet_address', 'status',
            'notarized_at',
        ]

    def get_document_name(self, obj):
        try:
            return obj.document.original_filename if obj.document else 'Unknown'
        except Exception:
            return 'Unknown'

    def get_notarized_by_name(self, obj):
        try:
            return obj.notarized_by.full_name if obj.notarized_by else 'Unknown'
        except Exception:
            return 'Unknown'


class VerificationLogSerializer(serializers.ModelSerializer):
    document_name     = serializers.SerializerMethodField()
    verified_by_name  = serializers.SerializerMethodField()
    verified_by_email = serializers.SerializerMethodField()

    class Meta:
        model  = VerificationLog
        fields = [
            'id', 'document', 'document_name',
            'verified_by', 'verified_by_name', 'verified_by_email',
            'uploaded_hash', 'blockchain_hash',
            'is_authentic', 'result_type', 'forensic_data',
            'verified_at',
        ]

    def get_document_name(self, obj):
        try:
            return obj.document.original_filename if obj.document else 'Unknown'
        except Exception:
            return 'Unknown'

    def get_verified_by_name(self, obj):
        try:
            return obj.verified_by.full_name if obj.verified_by else 'Unknown'
        except Exception:
            return 'Unknown'

    def get_verified_by_email(self, obj):
        try:
            return obj.verified_by.email if obj.verified_by else ''
        except Exception:
            return ''


# ── ADD THIS TO api.js notarizationAPI object ──────────────────────
# adminDashboard: () => API.get('/notarization/admin/dashboard/'),
# verificationDetail: (id) => API.get('/notarization/verification/' + id + '/'),
