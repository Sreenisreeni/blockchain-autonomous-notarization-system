"""
Forensic Views — NEW FILE, zero changes to existing code.

3 new endpoints:
  POST /api/documents/diff/          → text diff between original and tampered
  POST /api/documents/rsid/          → RSID editing session analysis
  POST /api/documents/forensic-full/ → complete forensic report (diff + rsid + metadata)

Add to documents/urls.py:
  from .forensic_views import DiffView, RSIDView, FullForensicView
  urlpatterns += [
      path('diff/',          DiffView.as_view(),         name='diff'),
      path('rsid/',          RSIDView.as_view(),          name='rsid'),
      path('forensic-full/', FullForensicView.as_view(), name='forensic_full'),
  ]
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Document
from .diff_service import extract_text, compute_diff, get_diff_summary
from .rsid_service import analyze_rsid
from .metadata_service import extract_metadata


class DiffView(APIView):
    """Compare uploaded file text with stored original text."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'File is required'}, status=400)

        # Find original document by hash
        from .services import compute_sha256
        uploaded_hash = compute_sha256(file)

        # Try to find the original document
        doc = Document.objects.filter(sha256_hash=uploaded_hash).first()
        if doc:
            return Response({
                'is_same':    True,
                'diff':       [],
                'summary':    {'total': 0, 'changed': 0, 'added': 0, 'deleted': 0},
                'message':    'Files are identical — no differences found',
            })

        # File is different — find the original by looking up what was notarized
        # We need to find the original document this is a tampered version of
        # For now extract text from uploaded file and compare with stored original_text
        tampered_text = extract_text(file, file.content_type)

        if not tampered_text:
            return Response({
                'error': 'Could not extract text from this file type',
                'supported': ['DOCX', 'PDF'],
            })

        # Find original document — match by looking at similar filename or
        # let frontend pass document_id
        doc_id = request.data.get('document_id')
        if doc_id:
            try:
                original_doc = Document.objects.get(pk=doc_id)
                original_text = getattr(original_doc, 'original_text', None)

                if not original_text:
                    # Extract from stored file
                    if original_doc.file:
                        try:
                            orig_file = original_doc.file
                            orig_file.open('rb')
                            original_text = extract_text(orig_file, original_doc.file_type)
                            orig_file.close()
                        except Exception:
                            pass

                if original_text and tampered_text:
                    diff = compute_diff(original_text, tampered_text)
                    summary = get_diff_summary(diff)
                    return Response({
                        'is_same':  False,
                        'diff':     diff,
                        'summary':  summary,
                        'message':  f'{summary["total"]} differences found',
                    })
                else:
                    return Response({
                        'error': 'Could not extract original text for comparison'
                    })
            except Document.DoesNotExist:
                return Response({'error': 'Original document not found'}, status=404)

        return Response({
            'error': 'Please provide document_id of the original document',
            'tampered_text_preview': tampered_text[:200] if tampered_text else None,
        })


class RSIDView(APIView):
    """Analyze RSID editing sessions in a DOCX file."""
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
                'error': 'RSID analysis only available for Word documents (.docx)',
                'total_sessions': 0,
            })

        content = file.read()
        file.seek(0)
        result = analyze_rsid(file, content)
        return Response(result)


class FullForensicView(APIView):
    """
    Complete forensic report — combines all analysis:
    metadata + track changes + RSID + diff
    Called automatically after TAMPERED result.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'File is required'}, status=400)

        content = file.read()
        file.seek(0)

        report = {
            'filename':   file.name,
            'file_type':  file.content_type,
            'metadata':   None,
            'rsid':       None,
            'diff':       None,
            'summary':    '',
        }

        # 1. Metadata
        try:
            file.seek(0)
            report['metadata'] = extract_metadata(file, file.name, file.content_type)
        except Exception as e:
            report['metadata'] = {'error': str(e)}

        # 2. RSID (DOCX only)
        allowed_docx = [
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/msword',
        ]
        if file.content_type in allowed_docx:
            try:
                file.seek(0)
                report['rsid'] = analyze_rsid(file, content)
            except Exception as e:
                report['rsid'] = {'error': str(e)}

        # 3. Diff (if document_id provided)
        doc_id = request.data.get('document_id')
        if doc_id:
            try:
                original_doc = Document.objects.get(pk=doc_id)
                file.seek(0)
                tampered_text = extract_text(file, file.content_type)
                original_text = None

                if original_doc.file:
                    try:
                        orig_file = original_doc.file
                        orig_file.open('rb')
                        original_text = extract_text(orig_file, original_doc.file_type)
                        orig_file.close()
                    except Exception:
                        pass

                if original_text and tampered_text:
                    diff = compute_diff(original_text, tampered_text)
                    report['diff'] = {
                        'changes': diff,
                        'summary': get_diff_summary(diff),
                    }
            except Exception as e:
                report['diff'] = {'error': str(e)}

        # Build summary
        parts = []
        if report.get('rsid') and report['rsid'].get('total_sessions', 0) > 1:
            parts.append(
                f"Document edited in {report['rsid']['total_sessions']} sessions"
            )
        if report.get('diff') and report['diff'].get('summary', {}).get('total', 0) > 0:
            s = report['diff']['summary']
            parts.append(
                f"{s['total']} changes found: "
                f"{s['changed']} modified, {s['added']} added, {s['deleted']} deleted"
            )
        report['summary'] = ' | '.join(parts) if parts else 'Forensic analysis complete'

        return Response(report)
