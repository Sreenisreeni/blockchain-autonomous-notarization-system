from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from .models import Document
from .serializers import DocumentSerializer, DocumentUploadSerializer
from .services import compute_sha256, upload_to_ipfs


class DocumentUploadView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        s = DocumentUploadSerializer(data=request.data)
        if not s.is_valid():
            return Response(s.errors, status=400)

        file  = s.validated_data['file']
        title = s.validated_data.get('title') or file.name

        doc_hash = compute_sha256(file)

        if Document.objects.filter(sha256_hash=doc_hash).exists():
            existing = Document.objects.get(sha256_hash=doc_hash)
            return Response({
                'message': 'Document already exists on the system',
                'document': DocumentSerializer(existing).data
            }, status=200)

        cid, ipfs_url = upload_to_ipfs(file, file.name)

        doc = Document.objects.create(
            owner             = request.user,
            title             = title,
            original_filename = file.name,
            file              = file,
            file_size         = file.size,
            file_type         = file.content_type,
            sha256_hash       = doc_hash,
            ipfs_cid          = cid,
            ipfs_url          = ipfs_url,
            status            = 'ipfs_stored',
        )

        # Store content fingerprint
        try:
            from .fingerprint_service import extract_text_content, build_fingerprint
            file.seek(0)
            text = extract_text_content(file, file.content_type)
            if text:
                doc.content_fingerprint = build_fingerprint(text)
                doc.save()
        except Exception as e:
            print(f'[Upload] Fingerprint error: {e}')

        # Store perceptual hash for images
        try:
            image_types = ['image/jpeg', 'image/jpg', 'image/png',
                           'image/bmp', 'image/tiff']
            if file.content_type in image_types:
                from .phash_service import compute_phash
                file.seek(0)
                doc.perceptual_hash = compute_phash(file)
                doc.save()
        except Exception as e:
            print(f'[Upload] pHash error: {e}')

        return Response({
            'message':  'Document uploaded and hashed successfully',
            'document': DocumentSerializer(doc).data
        }, status=201)


class DocumentListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        docs = Document.objects.filter(owner=request.user)
        return Response(DocumentSerializer(docs, many=True).data)


class DocumentDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            doc = Document.objects.get(pk=pk, owner=request.user)
            return Response(DocumentSerializer(doc).data)
        except Document.DoesNotExist:
            return Response({'error': 'Document not found'}, status=404)

    def delete(self, request, pk):
        try:
            doc = Document.objects.get(pk=pk, owner=request.user)
            # Only allow delete if not notarized
            if doc.status == 'notarized':
                return Response({
                    'error': 'Cannot delete a notarized document — '
                             'blockchain record is permanent'
                }, status=400)
            doc.delete()
            return Response({'message': 'Document deleted successfully'}, status=200)
        except Document.DoesNotExist:
            return Response({'error': 'Document not found'}, status=404)


class AdminDocumentListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)
        docs = Document.objects.select_related('owner').all()
        return Response(DocumentSerializer(docs, many=True).data)

    def delete(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)
        doc_id = request.data.get('document_id')
        if not doc_id:
            return Response({'error': 'document_id required'}, status=400)
        try:
            doc = Document.objects.get(pk=doc_id)
            doc.delete()
            return Response({'message': 'Document deleted by admin'}, status=200)
        except Document.DoesNotExist:
            return Response({'error': 'Document not found'}, status=404)
