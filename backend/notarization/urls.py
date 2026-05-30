from django.urls import path
from . import views

urlpatterns = [
    path('notarize/',              views.NotarizeView.as_view(),            name='notarize'),
    path('verify/',                views.VerifyView.as_view(),              name='verify'),
    path('history/',               views.HistoryView.as_view(),             name='history'),
    path('verification/<uuid:pk>/', views.VerificationDetailView.as_view(), name='verification_detail'),
    path('admin/dashboard/',       views.AdminDashboardView.as_view(),      name='admin_dashboard'),
    path('admin/logs/',            views.AdminLogsView.as_view(),           name='admin_logs'),
]

from .certificate_views import DownloadCertificateView
from .fake_detector_views import AnalyzeDocumentView
urlpatterns += [
    path('<uuid:pk>/certificate/', DownloadCertificateView.as_view(), name='certificate'),
    path('analyze/',               AnalyzeDocumentView.as_view(),     name='analyze'),
]