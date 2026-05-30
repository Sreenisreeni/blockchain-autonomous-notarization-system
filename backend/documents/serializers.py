from rest_framework import serializers
from .models import Document

class DocumentSerializer(serializers.ModelSerializer):
    owner_name       = serializers.CharField(source='owner.full_name', read_only=True)
    file_size_display= serializers.SerializerMethodField()

    class Meta:
        model  = Document
        fields = ['id','title','original_filename','file_type','file_size',
                  'file_size_display','sha256_hash','ipfs_cid','ipfs_url',
                  'status','owner_name','created_at','updated_at']
        read_only_fields = ['id','sha256_hash','ipfs_cid','ipfs_url','status','created_at']

    def get_file_size_display(self, obj):
        s = obj.file_size
        if s < 1024: return f"{s} B"
        if s < 1024**2: return f"{s/1024:.1f} KB"
        return f"{s/1024**2:.2f} MB"

class DocumentUploadSerializer(serializers.Serializer):
    file  = serializers.FileField()
    title = serializers.CharField(max_length=255, required=False, allow_blank=True)
