"""
Track Changes Views — NEW FILE, zero changes to existing code.

Adds one new endpoint:
  POST /api/documents/track-changes/  → extract all editor history from DOCX

Add to documents/urls.py at the bottom:
  from .track_changes_views import TrackChangesView
  urlpatterns += [
      path('track-changes/', TrackChangesView.as_view(), name='track_changes'),
  ]
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .track_changes_service import extract_track_changes


class TrackChangesView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'File is required'}, status=400)

        allowed = [
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/msword',
        ]
        if file.content_type not in allowed:
            return Response({
                'has_track_changes': False,
                'error': 'Track changes only available for Word documents (.docx)',
            })

        content = file.read()
        file.seek(0)

        result = extract_track_changes(file, content)
        return Response(result)
