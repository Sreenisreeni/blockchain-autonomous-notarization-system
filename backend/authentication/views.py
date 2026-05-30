from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from .serializers import RegisterSerializer, LoginSerializer, UserProfileSerializer
from .models import User

def get_tokens(user):
    refresh = RefreshToken.for_user(user)
    return {'refresh': str(refresh), 'access': str(refresh.access_token)}

class RegisterView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        s = RegisterSerializer(data=request.data)
        if s.is_valid():
            user = s.save()
            return Response({'message': 'Registration successful. eID verified.',
                             'user': UserProfileSerializer(user).data,
                             'tokens': get_tokens(user)}, status=201)
        return Response(s.errors, status=400)

class LoginView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        s = LoginSerializer(data=request.data)
        if s.is_valid():
            user = s.validated_data['user']
            return Response({'message': 'Login successful',
                             'user': UserProfileSerializer(user).data,
                             'tokens': get_tokens(user)})
        return Response(s.errors, status=401)

class ProfileView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        return Response(UserProfileSerializer(request.user).data)
    def patch(self, request):
        s = UserProfileSerializer(request.user, data=request.data, partial=True)
        if s.is_valid():
            s.save()
            return Response(s.data)
        return Response(s.errors, status=400)

class AdminStatsView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)
        from documents.models import Document
        from notarization.models import NotarizationRecord
        return Response({
            'total_users':             User.objects.count(),
            'verified_users':          User.objects.filter(eid_verified=True).count(),
            'total_documents':         Document.objects.count(),
            'notarized_documents':     Document.objects.filter(status='notarized').count(),
            'total_transactions':      NotarizationRecord.objects.count(),
            'successful_transactions': NotarizationRecord.objects.filter(status='success').count(),
            'users': UserProfileSerializer(User.objects.order_by('-created_at')[:20], many=True).data,
        })
