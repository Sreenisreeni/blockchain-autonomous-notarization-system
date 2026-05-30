from django.db import models
import uuid

class Document(models.Model):
    STATUS_CHOICES = [
        ('uploaded',  'Uploaded'),
        ('hashing',   'Hashing'),
        ('ipfs_stored','IPFS Stored'),
        ('notarized', 'Notarized'),
        ('tampered',  'Tampered Detected'),
    ]
    id                = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner             = models.ForeignKey('authentication.User', on_delete=models.CASCADE, related_name='documents')
    title             = models.CharField(max_length=255)
    original_filename = models.CharField(max_length=255)
    file              = models.FileField(upload_to='documents/%Y/%m/')
    file_size         = models.BigIntegerField(default=0)
    file_type         = models.CharField(max_length=100)
    sha256_hash       = models.CharField(max_length=64, unique=True)
    ipfs_cid          = models.CharField(max_length=100, blank=True)
    ipfs_url          = models.URLField(blank=True)
    status            = models.CharField(max_length=20, choices=STATUS_CHOICES, default='uploaded')
    created_at        = models.DateTimeField(auto_now_add=True)
    updated_at        = models.DateTimeField(auto_now=True)
    content_fingerprint = models.JSONField(null=True, blank=True)
    perceptual_hash     = models.CharField(max_length=64, null=True, blank=True)


    def __str__(self):
        return f"{self.original_filename} ({self.owner.full_name})"
    class Meta:
        ordering = ['-created_at']
