"""
Version Chain Service — NEW FILE, zero changes to existing code.

Records every submitted version on blockchain.
Links versions together to form a tamper-proof history chain.

Add to: backend/notarization/version_chain.py
"""

from django.utils import timezone


def record_version_submission(document, submitted_by, is_tampered, blockchain_result):
    """
    Record that someone submitted a version of this document.
    Creates a VersionSubmission record linking submitter to document.
    Called from verify view automatically.
    """
    try:
        from .models import VersionSubmission
        submission = VersionSubmission.objects.create(
            document        = document,
            submitted_by    = submitted_by,
            is_tampered     = is_tampered,
            submitted_hash  = document.sha256_hash,
            tx_hash         = blockchain_result.get('tx_hash', ''),
            block_number    = blockchain_result.get('block_number'),
            submitted_at    = timezone.now(),
        )
        return submission
    except Exception as e:
        print(f"[VersionChain] Error recording: {e}")
        return None


def get_version_chain(document_name):
    """Get all submissions for documents with this name."""
    try:
        from .models import VersionSubmission
        from documents.models import Document

        docs = Document.objects.filter(
            original_filename__iexact=document_name
        )
        submissions = VersionSubmission.objects.filter(
            document__in=docs
        ).select_related('document', 'submitted_by').order_by('submitted_at')

        return [{
            'version':        i + 1,
            'submitted_by':   s.submitted_by.full_name,
            'submitted_by_eid': s.submitted_by.eid_number,
            'wallet':         s.submitted_by.wallet_address,
            'did':            s.submitted_by.did,
            'submitted_at':   s.submitted_at.strftime('%d %b %Y, %I:%M %p'),
            'is_tampered':    s.is_tampered,
            'hash':           s.submitted_hash,
            'tx_hash':        s.tx_hash,
            'block_number':   s.block_number,
            'status':         'TAMPERED' if s.is_tampered else 'AUTHENTIC',
        } for i, s in enumerate(submissions)]
    except Exception as e:
        print(f"[VersionChain] Get chain error: {e}")
        return []
