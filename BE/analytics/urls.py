from django.urls import path
from . import views

urlpatterns = [
    path('summary/', views.SummaryView.as_view(), name='summary'),
    path('category-breakdown/', views.CategoryBreakdownView.as_view(), name='category-breakdown'),
    path('monthly-totals/', views.MonthlyTotalsView.as_view(), name='monthly-totals'),
    path('recent-activity/', views.RecentActivityView.as_view(), name='recent-activity'),
]
