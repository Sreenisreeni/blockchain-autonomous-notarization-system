"""
Certificate Views — NEW FILE, zero changes to existing views.py

Adds one new endpoint:
  GET /api/notarization/<id>/certificate/  → download PDF certificate

Add to notarization/urls.py:
  from .certificate_views import DownloadCertificateView
  path('<uuid:pk>/certificate/', DownloadCertificateView.as_view(), name='certificate'),
"""

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from django.http import HttpResponse
from .models import NotarizationRecord
from .certificate_service import generate_certificate


class DownloadCertificateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            record = NotarizationRecord.objects.select_related(
                'document', 'notarized_by'
            ).get(pk=pk)
        except NotarizationRecord.DoesNotExist:
            from rest_framework.response import Response
            return Response({'error': 'Notarization record not found'}, status=404)

        # Only allow owner or admin to download
        if record.notarized_by != request.user and not request.user.is_staff:
            from rest_framework.response import Response
            return Response({'error': 'Permission denied'}, status=403)

        pdf_bytes = generate_certificate(record)

        if not pdf_bytes:
            from rest_framework.response import Response
            return Response(
                {'error': 'Could not generate certificate. Install: pip install reportlab qrcode'},
                status=500
            )

        filename = f"BANS_Certificate_{record.document.original_filename}_{str(record.id)[:8]}.pdf"
        filename = filename.replace(' ', '_')

        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        response['Content-Length'] = len(pdf_bytes)
        return response
