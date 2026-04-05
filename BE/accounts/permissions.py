from rest_framework.permissions import BasePermission


class RolePermission(BasePermission):
    """
    Single permission class that checks role-based permissions.

    Each viewset should set `permission_resource` attribute (e.g. 'transactions').
    The required permission is built as: resource.action
    Supports wildcard: resource.* grants all actions on that resource.
    """

    ACTION_MAP = {
        'list': 'view',
        'retrieve': 'view',
        'create': 'create',
        'update': 'update',
        'partial_update': 'update',
        'destroy': 'delete',
    }

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        resource = getattr(view, 'permission_resource', None)
        if resource is None:
            return True

        action = view.action if hasattr(view, 'action') else request.method.lower()
        perm_action = self.ACTION_MAP.get(action, action)
        required = f'{resource}.{perm_action}'

        return request.user.has_perm_code(required)
