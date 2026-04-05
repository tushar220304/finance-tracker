from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register('', views.TransactionViewSet, basename='transactions')

category_router = DefaultRouter()
category_router.register('', views.CategoryViewSet, basename='categories')

urlpatterns = [
    path('export/csv/', views.ExportTransactionsCSV.as_view(), name='export-csv'),
    path('', include(router.urls)),
]

category_urlpatterns = [
    path('', include(category_router.urls)),
]
