from rest_framework.authentication import BaseAuthentication


class JWTAuthentication(BaseAuthentication):
    """Bridges the JWT middleware with DRF's authentication system."""

    def authenticate(self, request):
        user = getattr(request._request, 'user', None)
        if user and user.is_authenticated:
            return (user, None)
        return None
