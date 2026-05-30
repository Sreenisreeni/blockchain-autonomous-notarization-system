from django.urls import path
from . import views

urlpatterns = [
    path('upload/',    views.DocumentUploadView.as_view(),    name='doc_upload'),
    path('',           views.DocumentListView.as_view(),      name='doc_list'),
    path('<uuid:pk>/', views.DocumentDetailView.as_view(),    name='doc_detail'),
    path('admin/all/', views.AdminDocumentListView.as_view(), name='admin_docs'),
]

from .ocr_views import OCRHashView, OCRVerifyView
from .metadata_views import DocumentMetadataView
from .track_changes_views import TrackChangesView
from .forensic_views import DiffView, RSIDView, FullForensicView

urlpatterns += [
    path('ocr-hash/',      OCRHashView.as_view(),          name='ocr_hash'),
    path('ocr-verify/',    OCRVerifyView.as_view(),         name='ocr_verify'),
    path('metadata/',      DocumentMetadataView.as_view(),  name='doc_metadata'),
    path('track-changes/', TrackChangesView.as_view(),      name='track_changes'),
    path('diff/',          DiffView.as_view(),              name='diff'),
    path('rsid/',          RSIDView.as_view(),              name='rsid'),
    path('forensic-full/', FullForensicView.as_view(),      name='forensic_full'),
]
