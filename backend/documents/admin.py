from django.contrib import admin
from .models import Document

@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display  = ['original_filename','owner','status','sha256_hash','ipfs_cid','created_at']
    list_filter   = ['status']
    search_fields = ['original_filename','sha256_hash','ipfs_cid']
    readonly_fields = ['sha256_hash','ipfs_cid','ipfs_url','created_at']
