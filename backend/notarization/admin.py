from django.contrib import admin
from .models import NotarizationRecord, VerificationLog

@admin.register(NotarizationRecord)
class NotarizationAdmin(admin.ModelAdmin):
    list_display = ['document','notarized_by','status','tx_hash','block_number','notarized_at']
    list_filter  = ['status']
    readonly_fields = ['tx_hash','block_number','block_hash','gas_used','notarized_at']

@admin.register(VerificationLog)
class VerificationLogAdmin(admin.ModelAdmin):
    list_display = ['document','verified_by','is_authentic','verified_at']
    list_filter  = ['is_authentic']
    readonly_fields = ['uploaded_hash','blockchain_hash','verified_at']
