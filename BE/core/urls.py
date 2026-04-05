from django.urls import path, include
from transactions.urls import category_urlpatterns

urlpatterns = [
    path('api/accounts/', include('accounts.urls')),
    path('api/transactions/', include('transactions.urls')),
    path('api/categories/', include(category_urlpatterns)),
    path('api/analytics/', include('analytics.urls')),
]
