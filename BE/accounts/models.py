from django.db import models
from django.contrib.auth.models import AbstractUser


class Permission(models.Model):
    codename = models.CharField(max_length=100, unique=True)
    description = models.CharField(max_length=255, blank=True)

    def __str__(self):
        return self.codename


class Role(models.Model):
    name = models.CharField(max_length=50, unique=True)
    permissions = models.ManyToManyField(Permission, blank=True, related_name='roles')

    def __str__(self):
        return self.name


class User(AbstractUser):
    roles = models.ManyToManyField(Role, blank=True, related_name='users')

    def get_all_permissions_list(self):
        return list(
            Permission.objects.filter(
                roles__users=self
            ).values_list('codename', flat=True).distinct()
        )

    def has_perm_code(self, perm_code):
        """Check if user has a specific permission like 'transactions.view' or wildcard 'transactions.*'"""
        perms = self.get_all_permissions_list()
        if perm_code in perms:
            return True
        resource = perm_code.split('.')[0]
        return f'{resource}.*' in perms
