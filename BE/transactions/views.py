import csv
from django.http import HttpResponse
from rest_framework import viewsets
from rest_framework.views import APIView
from rest_framework.response import Response
from django_filters import rest_framework as filters

from accounts.permissions import RolePermission
from .models import Transaction, Category
from .serializers import TransactionSerializer, CategorySerializer


class TransactionFilter(filters.FilterSet):
    date_from = filters.DateFilter(field_name='date', lookup_expr='gte')
    date_to = filters.DateFilter(field_name='date', lookup_expr='lte')
    amount_min = filters.NumberFilter(field_name='amount', lookup_expr='gte')
    amount_max = filters.NumberFilter(field_name='amount', lookup_expr='lte')

    class Meta:
        model = Transaction
        fields = ['type', 'category', 'date_from', 'date_to', 'amount_min', 'amount_max']


class TransactionViewSet(viewsets.ModelViewSet):
    serializer_class = TransactionSerializer
    permission_classes = [RolePermission]
    permission_resource = 'transactions'
    filterset_class = TransactionFilter
    search_fields = ['notes']
    ordering_fields = ['date', 'amount', 'created_at']

    def get_queryset(self):
        qs = Transaction.objects.select_related('category')
        user_id = self.request.query_params.get('user_id')
        if user_id:
            qs = qs.filter(user_id=user_id)
        return qs

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)
        if self.action in ('update', 'partial_update', 'destroy'):
            if obj.user != request.user and not request.user.has_perm_code('users.update'):
                self.permission_denied(request)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [RolePermission]
    permission_resource = 'categories'
    pagination_class = None


class ExportTransactionsCSV(APIView):
    permission_classes = [RolePermission]
    permission_resource = 'transactions'
    action = 'view'

    def get(self, request):
        qs = Transaction.objects.select_related('category').filter(user=request.user)
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="transactions.csv"'

        writer = csv.writer(response)
        writer.writerow(['ID', 'Amount', 'Type', 'Category', 'Date', 'Notes'])
        for t in qs:
            writer.writerow([
                t.id, t.amount, t.type,
                t.category.name if t.category else '',
                t.date, t.notes,
            ])
        return response
