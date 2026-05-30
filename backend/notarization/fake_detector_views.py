"""
Fake Detector Views — NEW FILE, zero changes to existing views.py

Adds one new endpoint:
  POST /api/notarization/analyze/   → analyze document for signs of being fake

Add to notarization/urls.py:
  from .fake_detector_views import AnalyzeDocumentView
  path('analyze/', AnalyzeDocumentView.as_view(), name='analyze'),
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .fake_detector import analyze_document


class AnalyzeDocumentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'File is required'}, status=400)

        result = analyze_document(file, file.content_type)

        # Add human-readable summary
        if not result['analyzed']:
            summary = 'Document analysis not available for this file type'
        elif result['risk_level'] == 'low':
            summary = 'No signs of manipulation detected. Document appears genuine.'
        elif result['risk_level'] == 'medium':
            summary = 'Some suspicious indicators found. Manual review recommended before notarizing.'
        else:
            summary = 'High risk of document manipulation. Do NOT notarize without physical verification.'

        return Response({
            'risk_score':     result['risk_score'],
            'risk_level':     result['risk_level'],
            'recommendation': result['recommendation'],
            'summary':        summary,
            'flags':          result['flags'],
            'details':        result['details'],
            'analyzed':       result['analyzed'],
        })
