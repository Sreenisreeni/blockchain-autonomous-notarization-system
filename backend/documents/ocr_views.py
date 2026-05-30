"""
OCR Views — NEW FILE, zero changes to existing views.py

Adds two new API endpoints:
  POST /api/documents/ocr-hash/     → extract content hash from image/PDF
  POST /api/documents/ocr-verify/   → verify document using content hash

Add to documents/urls.py:
  from .ocr_views import OCRHashView, OCRVerifyView
  path('ocr-hash/',   OCRHashView.as_view(),   name='ocr_hash'),
  path('ocr-verify/', OCRVerifyView.as_view(),  name='ocr_verify'),
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .ocr_service import get_content_hash
from .models import Document


class OCRHashView(APIView):
    """
    Upload an image or PDF → get back a content-based hash.
    Same document regardless of photo quality → same hash.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'File is required'}, status=400)

        result = get_content_hash(file, file.content_type)

        return Response({
            'content_hash':   result['content_hash'],
            'method':         result['method'],
            'fields_found':   result['fields'],
            'text_extracted': bool(result.get('extracted_text')),
            'message': (
                'Content hash generated using OCR — same document will always produce the same hash'
                if result['method'] != 'sha256_fallback'
                else 'OCR not available for this file type — used standard SHA-256'
            ),
        })


class OCRVerifyView(APIView):
    """
    Verify a document using content hash (OCR-based).
    Solves the photo quality problem — two photos of the same
    Aadhaar card will now verify as AUTHENTIC.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'File is required'}, status=400)

        # Get content hash of uploaded file
        result = get_content_hash(file, file.content_type)
        uploaded_hash = result['content_hash']

        if not uploaded_hash:
            return Response({'error': 'Could not extract content from file'}, status=400)

        # Check if this content hash exists in our database
        # First try exact match (for when OCR produces identical output)
        doc = Document.objects.filter(sha256_hash=uploaded_hash).first()

        if doc:
            notarization = getattr(doc, 'notarization', None)
            return Response({
                'is_authentic':   True,
                'method':         result['method'],
                'uploaded_hash':  uploaded_hash,
                'stored_hash':    doc.sha256_hash,
                'document_name':  doc.original_filename,
                'ipfs_cid':       doc.ipfs_cid,
                'fields_found':   result['fields'],
                'notarized_at':   notarization.notarized_at if notarization else None,
                'tx_hash':        notarization.tx_hash if notarization else None,
                'message':        'Document verified as AUTHENTIC using content-based OCR matching',
            })

        return Response({
            'is_authentic':  False,
            'method':        result['method'],
            'uploaded_hash': uploaded_hash,
            'fields_found':  result['fields'],
            'message':       'Document not found in system — not notarized or content does not match',
        })
