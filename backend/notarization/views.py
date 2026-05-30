from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from documents.models import Document
from documents.services import compute_sha256
from .models import NotarizationRecord, VerificationLog
from .serializers import NotarizationRecordSerializer, VerificationLogSerializer
from .blockchain import notarize_on_blockchain, verify_on_blockchain


def _collect_forensic_data(file, file_type, filename):
    forensic = {}
    try:
        from documents.metadata_service import extract_metadata
        file.seek(0)
        forensic['metadata'] = extract_metadata(file, filename, file_type)
    except Exception as e:
        forensic['metadata'] = {'error': str(e)}

    docx_types = [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
    ]
    if file_type in docx_types:
        try:
            from documents.rsid_service import analyze_rsid
            file.seek(0)
            content = file.read()
            file.seek(0)
            forensic['rsid'] = analyze_rsid(file, content)
        except Exception as e:
            forensic['rsid'] = {'error': str(e)}

        try:
            from documents.track_changes_service import extract_track_changes
            file.seek(0)
            content = file.read()
            file.seek(0)
            forensic['track_changes'] = extract_track_changes(file, content)
        except Exception as e:
            forensic['track_changes'] = {'error': str(e)}

    return forensic


def _build_tamper_response(doc, uploaded_hash, forensic, similarity_score=None):
    tamper_reasons = [
        'Hash mismatch — file content differs from blockchain record',
    ]
    if similarity_score:
        tamper_reasons.append(
            f'Content similarity: {similarity_score}% — same document detected despite rename'
        )
    meta_cats = forensic.get('metadata', {}).get('categories', [])
    for cat in meta_cats:
        for field in cat.get('fields', []):
            if '⚠' in field.get('label', ''):
                tamper_reasons.append(field.get('value', ''))
    rsid = forensic.get('rsid', {})
    if rsid.get('suspicious'):
        for r in rsid.get('suspicious_reasons', []):
            tamper_reasons.append(r)
    tc = forensic.get('track_changes', {})
    if tc.get('has_track_changes') and tc.get('editors'):
        tamper_reasons.append(
            f"Track Changes: {len(tc['editors'])} editor(s) — "
            + ', '.join(tc['editors'])
        )
    notarization = getattr(doc, 'notarization', None)
    return {
        'is_authentic':     False,
        'result_type':      'tampered',
        'message':          'Document has been TAMPERED — content modified after notarization',
        'uploaded_hash':    uploaded_hash,
        'blockchain_hash':  doc.sha256_hash,
        'document_name':    doc.original_filename,
        'document_id':      str(doc.id),
        'notarized_at':     notarization.notarized_at if notarization else None,
        'tx_hash':          notarization.tx_hash if notarization else None,
        'similarity_score': similarity_score,
        'tamper_reasons':   tamper_reasons,
        'forensic':         forensic,
    }


class NotarizeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        doc_id = request.data.get('document_id')
        if not doc_id:
            return Response({'error': 'document_id is required'}, status=400)
        try:
            doc = Document.objects.get(pk=doc_id, owner=request.user)
        except Document.DoesNotExist:
            return Response({'error': 'Document not found'}, status=404)
        if hasattr(doc, 'notarization'):
            return Response({
                'message': 'Document already notarized',
                'record': NotarizationRecordSerializer(doc.notarization).data
            })
        result = notarize_on_blockchain(doc.sha256_hash, request.user.wallet_address)
        if result['status'] == 'success':
            record = NotarizationRecord.objects.create(
                document       = doc,
                notarized_by   = request.user,
                tx_hash        = result['tx_hash'],
                block_number   = result.get('block_number'),
                block_hash     = result.get('block_hash', ''),
                gas_used       = result.get('gas_used'),
                wallet_address = request.user.wallet_address,
                status         = 'success',
            )
            doc.status = 'notarized'
            doc.save()
            return Response({
                'message':   'Document notarized on blockchain successfully',
                'record':    NotarizationRecordSerializer(record).data,
                'simulated': result.get('simulated', False),
            }, status=201)
        else:
            return Response({'error': 'Blockchain transaction failed'}, status=500)


class VerifyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'File is required'}, status=400)

        uploaded_hash = compute_sha256(file)
        filename      = file.name
        file_type     = file.content_type
        forensic      = _collect_forensic_data(file, file_type, filename)

        # Step 1: Exact hash match
        try:
            doc          = Document.objects.get(sha256_hash=uploaded_hash)
            is_authentic = doc.status == 'notarized'
            result_type  = 'authentic' if is_authentic else 'tampered'
            tamper_reasons = []
            if not is_authentic:
                tamper_reasons.append(
                    'Hash mismatch — file content differs from blockchain record'
                )
            VerificationLog.objects.create(
                document        = doc,
                verified_by     = request.user,
                uploaded_hash   = uploaded_hash,
                blockchain_hash = doc.sha256_hash,
                is_authentic    = is_authentic,
                result_type     = result_type,
                forensic_data   = forensic,
            )
            notarization = getattr(doc, 'notarization', None)
            return Response({
                'is_authentic':    is_authentic,
                'result_type':     result_type,
                'message':         'Document is AUTHENTIC' if is_authentic
                                   else 'Document has been TAMPERED',
                'uploaded_hash':   uploaded_hash,
                'blockchain_hash': doc.sha256_hash,
                'document_name':   doc.original_filename,
                'document_id':     str(doc.id),
                'ipfs_cid':        doc.ipfs_cid,
                'notarized_at':    notarization.notarized_at if notarization else None,
                'tx_hash':         notarization.tx_hash if notarization else None,
                'block_number':    notarization.block_number if notarization else None,
                'tamper_reasons':  tamper_reasons,
                'forensic':        forensic,
            })
        except Document.DoesNotExist:
            pass

        # Step 2: Content fingerprint
        text_types = [
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/msword',
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel',
        ]
        if file_type in text_types:
            try:
                from documents.fingerprint_service import (
                    extract_text_content, find_similar_document
                )
                file.seek(0)
                uploaded_text = extract_text_content(file, file_type)
                if uploaded_text:
                    similar_doc, score = find_similar_document(
                        uploaded_text, threshold=85
                    )
                    if similar_doc:
                        notarization = getattr(similar_doc, 'notarization', None)
                        if score == 100.0:
                            VerificationLog.objects.create(
                                document        = similar_doc,
                                verified_by     = request.user,
                                uploaded_hash   = uploaded_hash,
                                blockchain_hash = similar_doc.sha256_hash,
                                is_authentic    = True,
                                result_type     = 'authentic',
                                forensic_data   = forensic,
                            )
                            return Response({
                                'is_authentic':     True,
                                'result_type':      'authentic',
                                'message':          'Document is AUTHENTIC — content unchanged',
                                'uploaded_hash':    uploaded_hash,
                                'blockchain_hash':  similar_doc.sha256_hash,
                                'document_name':    similar_doc.original_filename,
                                'document_id':      str(similar_doc.id),
                                'notarized_at':     notarization.notarized_at if notarization else None,
                                'tx_hash':          notarization.tx_hash if notarization else None,
                                'similarity_score': score,
                                'forensic':         forensic,
                            })
                        else:
                            data = _build_tamper_response(
                                similar_doc, uploaded_hash, forensic,
                                similarity_score=score
                            )
                            VerificationLog.objects.create(
                                document        = similar_doc,
                                verified_by     = request.user,
                                uploaded_hash   = uploaded_hash,
                                blockchain_hash = similar_doc.sha256_hash,
                                is_authentic    = False,
                                result_type     = 'tampered',
                                forensic_data   = forensic,
                            )
                            return Response(data)
            except Exception as e:
                print(f'[Verify] Fingerprint step error: {e}')

        # Step 3: Perceptual hash
        image_types = [
            'image/jpeg', 'image/jpg', 'image/png',
            'image/bmp', 'image/tiff'
        ]
        if file_type in image_types:
            try:
                from documents.phash_service import find_similar_image
                file.seek(0)
                similar_doc, score = find_similar_image(file, threshold=95)
                if similar_doc:
                    notarization = getattr(similar_doc, 'notarization', None)
                    if score == 100.0:
                        VerificationLog.objects.create(
                            document        = similar_doc,
                            verified_by     = request.user,
                            uploaded_hash   = uploaded_hash,
                            blockchain_hash = similar_doc.sha256_hash,
                            is_authentic    = True,
                            result_type     = 'authentic',
                            forensic_data   = forensic,
                        )
                        return Response({
                            'is_authentic':     True,
                            'result_type':      'authentic',
                            'message':          'Document is AUTHENTIC — content unchanged',
                            'uploaded_hash':    uploaded_hash,
                            'blockchain_hash':  similar_doc.sha256_hash,
                            'document_name':    similar_doc.original_filename,
                            'document_id':      str(similar_doc.id),
                            'notarized_at':     notarization.notarized_at if notarization else None,
                            'tx_hash':          notarization.tx_hash if notarization else None,
                            'similarity_score': score,
                            'forensic':         forensic,
                        })
                    else:
                        data = _build_tamper_response(
                            similar_doc, uploaded_hash, forensic,
                            similarity_score=score
                        )
                        VerificationLog.objects.create(
                            document        = similar_doc,
                            verified_by     = request.user,
                            uploaded_hash   = uploaded_hash,
                            blockchain_hash = similar_doc.sha256_hash,
                            is_authentic    = False,
                            result_type     = 'tampered',
                            forensic_data   = forensic,
                        )
                        return Response(data)
            except Exception as e:
                print(f'[Verify] pHash step error: {e}')

        # Step 4: Not found
        try:
            VerificationLog.objects.create(
                document        = None,
                verified_by     = request.user,
                uploaded_hash   = uploaded_hash,
                blockchain_hash = '',
                is_authentic    = False,
                result_type     = 'not_found',
                forensic_data   = forensic,
            )
        except Exception:
            pass

        return Response({
            'is_authentic':  False,
            'result_type':   'not_found',
            'message':       'This document has not been notarized in this system.',
            'uploaded_hash': uploaded_hash,
            'forensic':      forensic,
        })


class HistoryView(APIView):
    """Everyone sees only their own data — admin included."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        records = NotarizationRecord.objects.filter(
            notarized_by=request.user
        ).select_related('document').order_by('-notarized_at')

        logs = VerificationLog.objects.filter(
            verified_by=request.user
        ).select_related('document').order_by('-verified_at')

        return Response({
            'notarizations': NotarizationRecordSerializer(records, many=True).data,
            'verifications': VerificationLogSerializer(logs, many=True).data,
            'is_admin':      request.user.is_staff,
        })


class VerificationDetailView(APIView):
    """User sees own — admin sees all."""
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            if request.user.is_staff:
                log = VerificationLog.objects.select_related(
                    'document', 'verified_by'
                ).get(pk=pk)
            else:
                log = VerificationLog.objects.select_related(
                    'document', 'verified_by'
                ).get(pk=pk, verified_by=request.user)
            return Response(VerificationLogSerializer(log).data)
        except VerificationLog.DoesNotExist:
            return Response({'error': 'Not found'}, status=404)


class AdminDashboardView(APIView):
    """Admin only — shows all users with their complete activity."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)

        from authentication.models import User

        total_users         = User.objects.count()
        total_docs          = Document.objects.count()
        total_notarized     = Document.objects.filter(status='notarized').count()
        total_verifications = VerificationLog.objects.count()
        total_tampered      = VerificationLog.objects.filter(result_type='tampered').count()
        total_not_found     = VerificationLog.objects.filter(result_type='not_found').count()

        users = User.objects.all().order_by('-created_at')
        users_data = []
        for user in users:
            user_logs = VerificationLog.objects.filter(
                verified_by=user
            ).order_by('-verified_at')
            user_notarizations = NotarizationRecord.objects.filter(
                notarized_by=user
            ).order_by('-notarized_at')
            users_data.append({
                'id':            user.id,
                'full_name':     user.full_name,
                'email':         user.email,
                'eid_number':    user.eid_number,
                'created_at':    user.created_at,
                'is_staff':      user.is_staff,
                'verifications': VerificationLogSerializer(user_logs, many=True).data,
                'notarizations': NotarizationRecordSerializer(
                    user_notarizations, many=True
                ).data,
            })

        return Response({
            'stats': {
                'total_users':         total_users,
                'total_documents':     total_docs,
                'total_notarized':     total_notarized,
                'total_verifications': total_verifications,
                'total_tampered':      total_tampered,
                'total_not_found':     total_not_found,
            },
            'users': users_data,
        })


class AdminLogsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)
        records = NotarizationRecord.objects.select_related(
            'document', 'notarized_by'
        ).all()
        logs = VerificationLog.objects.select_related(
            'document', 'verified_by'
        ).all()
        return Response({
            'transactions':      NotarizationRecordSerializer(records, many=True).data,
            'verification_logs': VerificationLogSerializer(logs, many=True).data,
        })