import jwt
from django.conf import settings
from django.contrib.auth.hashers import check_password
from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action

from .models import User, Role, Permission
from .serializers import (
    RegisterSerializer, LoginSerializer, UserSerializer,
    UserDetailSerializer, UserCreateSerializer, AssignRolesSerializer,
    RoleSerializer, PermissionSerializer,
)
from .permissions import RolePermission
from .utils import generate_tokens


class RegisterView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        access, refresh = generate_tokens(user)
        return Response({
            'user': UserDetailSerializer(user).data,
            'access_token': access,
            'refresh_token': refresh,
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        username = serializer.validated_data['username']
        password = serializer.validated_data['password']

        try:
            user = User.objects.get(username=username)
        except User.DoesNotExist:
            return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

        if not check_password(password, user.password):
            return Response({'error': 'Invalid credentials'}, status=status.HTTP_401_UNAUTHORIZED)

        if not user.is_active:
            return Response({'error': 'Account is disabled'}, status=status.HTTP_403_FORBIDDEN)

        access, refresh = generate_tokens(user)
        return Response({
            'user': UserDetailSerializer(user).data,
            'access_token': access,
            'refresh_token': refresh,
        })


class RefreshTokenView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        refresh_token = request.data.get('refresh_token')
        if not refresh_token:
            return Response({'error': 'Refresh token required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            payload = jwt.decode(refresh_token, settings.SECRET_KEY, algorithms=['HS256'])
            if payload.get('type') != 'refresh':
                return Response({'error': 'Invalid token type'}, status=status.HTTP_401_UNAUTHORIZED)

            user = User.objects.get(id=payload['user_id'])
            access, new_refresh = generate_tokens(user)
            return Response({
                'access_token': access,
                'refresh_token': new_refresh,
            })
        except jwt.ExpiredSignatureError:
            return Response({'error': 'Refresh token expired'}, status=status.HTTP_401_UNAUTHORIZED)
        except (jwt.InvalidTokenError, User.DoesNotExist):
            return Response({'error': 'Invalid refresh token'}, status=status.HTTP_401_UNAUTHORIZED)


class MeView(APIView):
    def get(self, request):
        serializer = UserDetailSerializer(request.user)
        return Response(serializer.data)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.prefetch_related('roles', 'roles__permissions').all()
    permission_classes = [RolePermission]
    permission_resource = 'users'

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        if self.action in ['retrieve']:
            return UserDetailSerializer
        return UserSerializer

    def perform_destroy(self, instance):
        if instance == self.request.user:
            raise Exception("Cannot delete yourself")
        instance.is_active = False
        instance.save()

    @action(detail=True, methods=['post'])
    def assign_roles(self, request, pk=None):
        user = self.get_object()
        serializer = AssignRolesSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        role_ids = serializer.validated_data['role_ids']
        roles = Role.objects.filter(id__in=role_ids)
        user.roles.set(roles)

        return Response(UserDetailSerializer(user).data)


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.prefetch_related('permissions').all()
    serializer_class = RoleSerializer
    permission_classes = [RolePermission]
    permission_resource = 'roles'


class PermissionListView(APIView):
    permission_classes = [RolePermission]

    permission_resource = 'roles'
    action = 'list'

    def get(self, request):
        permissions = Permission.objects.all()
        serializer = PermissionSerializer(permissions, many=True)
        return Response(serializer.data)
