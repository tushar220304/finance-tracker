from django.db.models import Sum, Count, Q
from django.db.models.functions import TruncMonth
from rest_framework.views import APIView
from rest_framework.response import Response

from accounts.permissions import RolePermission
from transactions.models import Transaction


class AnalyticsMixin:
    """Common logic to get the right queryset based on user role."""
    permission_classes = [RolePermission]
    permission_resource = 'analytics'
    action = 'view'

    def get_transactions(self, request):
        qs = Transaction.objects.select_related('category')
        user_id = request.query_params.get('user_id')
        if user_id:
            qs = qs.filter(user_id=user_id)
        return qs


class SummaryView(AnalyticsMixin, APIView):
    def get(self, request):
        qs = self.get_transactions(request)
        data = qs.aggregate(
            total_income=Sum('amount', filter=Q(type='income')),
            total_expenses=Sum('amount', filter=Q(type='expense')),
            transaction_count=Count('id'),
        )
        data['total_income'] = data['total_income'] or 0
        data['total_expenses'] = data['total_expenses'] or 0
        data['balance'] = data['total_income'] - data['total_expenses']
        return Response(data)


class CategoryBreakdownView(AnalyticsMixin, APIView):
    def get(self, request):
        qs = self.get_transactions(request)
        breakdown = (
            qs.values('type', 'category__id', 'category__name')
            .annotate(total=Sum('amount'), count=Count('id'))
            .order_by('type', '-total')
        )

        result = {'income': [], 'expense': []}
        for item in breakdown:
            entry = {
                'category_id': item['category__id'],
                'category': item['category__name'] or 'Uncategorized',
                'total': item['total'],
                'count': item['count'],
            }
            result[item['type']].append(entry)

        return Response(result)


class MonthlyTotalsView(AnalyticsMixin, APIView):
    def get(self, request):
        qs = self.get_transactions(request)
        monthly = (
            qs.annotate(month=TruncMonth('date'))
            .values('month')
            .annotate(
                income=Sum('amount', filter=Q(type='income')),
                expense=Sum('amount', filter=Q(type='expense')),
            )
            .order_by('-month')
        )

        result = []
        for item in monthly:
            result.append({
                'month': item['month'].strftime('%Y-%m'),
                'income': item['income'] or 0,
                'expense': item['expense'] or 0,
            })

        return Response(result)


class RecentActivityView(AnalyticsMixin, APIView):
    def get(self, request):
        qs = self.get_transactions(request)[:10]
        data = []
        for t in qs:
            data.append({
                'id': t.id,
                'amount': str(t.amount),
                'type': t.type,
                'category': t.category.name if t.category else None,
                'date': t.date.isoformat(),
                'notes': t.notes,
            })
        return Response(data)
