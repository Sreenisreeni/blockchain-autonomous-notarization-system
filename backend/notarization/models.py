from django.db import models
import uuid

class NotarizationRecord(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('success', 'Success'),
        ('failed',  'Failed'),
    ]
    id               = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    document         = models.OneToOneField('documents.Document', on_delete=models.CASCADE, related_name='notarization')
    notarized_by     = models.ForeignKey('authentication.User', on_delete=models.CASCADE)
    tx_hash          = models.CharField(max_length=66, blank=True)
    block_number     = models.BigIntegerField(null=True, blank=True)
    block_hash       = models.CharField(max_length=66, blank=True)
    gas_used         = models.BigIntegerField(null=True, blank=True)
    wallet_address   = models.CharField(max_length=42, blank=True)
    status           = models.CharField(max_length=10, choices=STATUS_CHOICES, default='pending')
    error_message    = models.TextField(blank=True)
    notarized_at     = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Notarization {self.tx_hash[:20]}... ({self.status})"
    class Meta:
        ordering = ['-notarized_at']

class VerificationLog(models.Model):
    id             = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    document = models.ForeignKey('documents.Document', on_delete=models.CASCADE, related_name='verifications', null=True, blank=True)
    verified_by    = models.ForeignKey('authentication.User', on_delete=models.CASCADE)
    uploaded_hash  = models.CharField(max_length=64)
    blockchain_hash= models.CharField(max_length=64, blank=True)
    is_authentic   = models.BooleanField(default=False)
    forensic_data = models.JSONField(null=True, blank=True)

    result_type = models.CharField(
         max_length=20,
         default='authentic',
         choices=[
            ('authentic', 'Authentic'),
            ('tampered', 'Tampered'),
            ('not_found', 'Not Found')
    ]
)
    verified_at    = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        result = "AUTHENTIC" if self.is_authentic else "TAMPERED"
        return f"Verification {result} — {self.verified_at}"
    class Meta:
        ordering = ['-verified_at']


class VersionSubmission(models.Model):
    id             = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    document       = models.ForeignKey('documents.Document', on_delete=models.CASCADE, related_name='version_submissions')
    submitted_by   = models.ForeignKey('authentication.User', on_delete=models.CASCADE)
    is_tampered    = models.BooleanField(default=False)
    submitted_hash = models.CharField(max_length=64)
    tx_hash        = models.CharField(max_length=66, blank=True)
    block_number   = models.BigIntegerField(null=True, blank=True)
    submitted_at   = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        status = 'TAMPERED' if self.is_tampered else 'AUTHENTIC'
        return f"{self.document.original_filename} — {self.submitted_by.full_name} — {status}"

    class Meta:
        ordering = ['submitted_at']

