"""
Metadata Views — NEW FILE, zero changes to existing code.

Adds one new endpoint:
  POST /api/documents/metadata/  → extract and return all metadata from uploaded file

Add to documents/urls.py at the bottom:
  from .metadata_views import DocumentMetadataView
  urlpatterns += [
      path('metadata/', DocumentMetadataView.as_view(), name='doc_metadata'),
  ]
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .metadata_service import extract_metadata


class DocumentMetadataView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'File is required'}, status=400)

        result = extract_metadata(file, file.name, file.content_type)
        return Response(result)
