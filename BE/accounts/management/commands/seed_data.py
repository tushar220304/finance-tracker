import random
from datetime import date, timedelta
from django.core.management.base import BaseCommand
from accounts.models import User, Role, Permission
from transactions.models import Category, Transaction


PERMISSIONS = [
    ('transactions.view', 'View transactions'),
    ('transactions.create', 'Create transactions'),
    ('transactions.update', 'Update transactions'),
    ('transactions.delete', 'Delete transactions'),
    ('categories.view', 'View categories'),
    ('categories.create', 'Create categories'),
    ('categories.update', 'Update categories'),
    ('categories.delete', 'Delete categories'),
    ('analytics.view', 'View analytics'),
    ('users.view', 'View users'),
    ('users.create', 'Create users'),
    ('users.update', 'Update users'),
    ('users.delete', 'Delete users'),
    ('roles.view', 'View roles'),
    ('roles.create', 'Create roles'),
    ('roles.update', 'Update roles'),
    ('roles.delete', 'Delete roles'),
]

ROLES = {
    'viewer': [
        'transactions.view',
        'categories.view',
        'analytics.view',
    ],
    'analyst': [
        'transactions.view',
        'transactions.create',
        'transactions.update',
        'transactions.delete',
        'categories.view',
        'analytics.view',
    ],
    'admin': [
        'transactions.*',
        'categories.*',
        'analytics.*',
        'users.*',
        'roles.*',
    ],
}

DEFAULT_CATEGORIES = [
    'Salary', 'Freelance', 'Investment', 'Gift',
    'Food', 'Transport', 'Shopping', 'Bills',
    'Entertainment', 'Health', 'Education', 'Other',
]

INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Gift']
EXPENSE_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Entertainment', 'Health', 'Education', 'Other']

DUMMY_TRANSACTIONS = [
    ('admin', '4500.00', 'income', 'Salary', '2026-01-05', 'January salary'),
    ('admin', '800.00', 'income', 'Freelance', '2026-01-12', 'Logo design project'),
    ('admin', '120.00', 'expense', 'Food', '2026-01-03', 'Weekly groceries'),
    ('admin', '85.00', 'expense', 'Food', '2026-01-10', 'Dinner with friends'),
    ('admin', '45.00', 'expense', 'Transport', '2026-01-08', 'Uber rides'),
    ('admin', '200.00', 'expense', 'Shopping', '2026-01-15', 'New headphones'),
    ('admin', '150.00', 'expense', 'Bills', '2026-01-01', 'Electricity bill'),
    ('admin', '60.00', 'expense', 'Bills', '2026-01-01', 'Internet bill'),
    ('admin', '30.00', 'expense', 'Entertainment', '2026-01-20', 'Movie tickets'),
    ('admin', '250.00', 'expense', 'Health', '2026-01-18', 'Gym membership'),
    ('admin', '4500.00', 'income', 'Salary', '2026-02-05', 'February salary'),
    ('admin', '1200.00', 'income', 'Freelance', '2026-02-20', 'Website redesign'),
    ('admin', '300.00', 'income', 'Investment', '2026-02-15', 'Stock dividends'),
    ('admin', '130.00', 'expense', 'Food', '2026-02-02', 'Weekly groceries'),
    ('admin', '95.00', 'expense', 'Food', '2026-02-14', 'Valentine dinner'),
    ('admin', '55.00', 'expense', 'Transport', '2026-02-10', 'Gas refill'),
    ('admin', '350.00', 'expense', 'Shopping', '2026-02-22', 'Winter jacket'),
    ('admin', '150.00', 'expense', 'Bills', '2026-02-01', 'Electricity bill'),
    ('admin', '60.00', 'expense', 'Bills', '2026-02-01', 'Internet bill'),
    ('admin', '40.00', 'expense', 'Entertainment', '2026-02-08', 'Netflix + Spotify'),
    ('admin', '75.00', 'expense', 'Education', '2026-02-25', 'Online course'),
    ('admin', '4500.00', 'income', 'Salary', '2026-03-05', 'March salary'),
    ('admin', '500.00', 'income', 'Gift', '2026-03-15', 'Birthday gift money'),
    ('admin', '140.00', 'expense', 'Food', '2026-03-01', 'Weekly groceries'),
    ('admin', '110.00', 'expense', 'Food', '2026-03-08', 'Brunch with family'),
    ('admin', '70.00', 'expense', 'Food', '2026-03-22', 'Takeout orders'),
    ('admin', '65.00', 'expense', 'Transport', '2026-03-12', 'Bus pass monthly'),
    ('admin', '180.00', 'expense', 'Shopping', '2026-03-18', 'Running shoes'),
    ('admin', '155.00', 'expense', 'Bills', '2026-03-01', 'Electricity bill'),
    ('admin', '60.00', 'expense', 'Bills', '2026-03-01', 'Internet bill'),
    ('admin', '45.00', 'expense', 'Bills', '2026-03-01', 'Phone bill'),
    ('admin', '250.00', 'expense', 'Health', '2026-03-10', 'Gym membership'),
    ('admin', '100.00', 'expense', 'Health', '2026-03-20', 'Doctor visit copay'),
    ('admin', '4500.00', 'income', 'Salary', '2026-04-05', 'April salary'),
    ('admin', '90.00', 'expense', 'Food', '2026-04-02', 'Groceries'),
    ('admin', '35.00', 'expense', 'Entertainment', '2026-04-03', 'Concert ticket'),

    ('analyst_user', '3800.00', 'income', 'Salary', '2026-02-05', 'February salary'),
    ('analyst_user', '600.00', 'income', 'Freelance', '2026-02-18', 'Data analysis gig'),
    ('analyst_user', '95.00', 'expense', 'Food', '2026-02-06', 'Groceries'),
    ('analyst_user', '40.00', 'expense', 'Transport', '2026-02-10', 'Metro card'),
    ('analyst_user', '120.00', 'expense', 'Bills', '2026-02-01', 'Utilities'),
    ('analyst_user', '3800.00', 'income', 'Salary', '2026-03-05', 'March salary'),
    ('analyst_user', '200.00', 'income', 'Investment', '2026-03-12', 'ETF returns'),
    ('analyst_user', '110.00', 'expense', 'Food', '2026-03-03', 'Groceries'),
    ('analyst_user', '85.00', 'expense', 'Food', '2026-03-15', 'Eating out'),
    ('analyst_user', '50.00', 'expense', 'Transport', '2026-03-08', 'Metro card'),
    ('analyst_user', '120.00', 'expense', 'Bills', '2026-03-01', 'Utilities'),
    ('analyst_user', '250.00', 'expense', 'Education', '2026-03-20', 'Python course'),
    ('analyst_user', '3800.00', 'income', 'Salary', '2026-04-05', 'April salary'),
    ('analyst_user', '70.00', 'expense', 'Food', '2026-04-02', 'Groceries'),
]


class Command(BaseCommand):
    help = 'Seed default permissions, roles, categories, users, and dummy transactions'

    def handle(self, *args, **options):
        for codename, desc in PERMISSIONS:
            Permission.objects.get_or_create(codename=codename, defaults={'description': desc})

        for resource in ['transactions', 'categories', 'analytics', 'users', 'roles']:
            Permission.objects.get_or_create(
                codename=f'{resource}.*',
                defaults={'description': f'All {resource} permissions'},
            )
        self.stdout.write('Permissions created.')

        for role_name, perm_codes in ROLES.items():
            role, _ = Role.objects.get_or_create(name=role_name)
            perms = Permission.objects.filter(codename__in=perm_codes)
            role.permissions.set(perms)
        self.stdout.write('Roles created.')

        for cat_name in DEFAULT_CATEGORIES:
            Category.objects.get_or_create(name=cat_name)
        self.stdout.write('Categories created.')

        admin_user = self._create_user('admin', 'admin@example.com', 'admin123', 'admin')
        analyst_user = self._create_user('analyst_user', 'analyst@example.com', 'analyst123', 'analyst')
        self._create_user('viewer_user', 'viewer@example.com', 'viewer123', 'viewer')
        self.stdout.write('Users created.')

        if Transaction.objects.count() == 0:
            user_map = {
                'admin': admin_user,
                'analyst_user': analyst_user,
            }
            cat_map = {c.name: c for c in Category.objects.all()}

            for username, amount, txn_type, cat_name, txn_date, notes in DUMMY_TRANSACTIONS:
                Transaction.objects.create(
                    user=user_map[username],
                    amount=amount,
                    type=txn_type,
                    category=cat_map[cat_name],
                    date=txn_date,
                    notes=notes,
                )
            self.stdout.write(f'{len(DUMMY_TRANSACTIONS)} transactions created.')
        else:
            self.stdout.write('Transactions already exist, skipping.')

        self.stdout.write(self.style.SUCCESS('Seed completed!'))

    def _create_user(self, username, email, password, role_name):
        user, created = User.objects.get_or_create(
            username=username,
            defaults={'email': email},
        )
        if created:
            user.set_password(password)
            user.save()
        role = Role.objects.get(name=role_name)
        user.roles.add(role)
        return user
