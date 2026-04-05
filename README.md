# Finance Tracker

## Project Overview

Python-based finance tracking system with Django REST Framework backend and React frontend. Users manage income/expense transactions with role-based access control.

## Commands

### Backend (run from `BE/`)
```bash
uv venv .venv                        # create virtualenv
source .venv/bin/activate             # activate
uv pip install -r requirements.txt    # install deps (Python 3.9+, Django 4.2)
python manage.py makemigrations       # create migrations
python manage.py migrate              # apply migrations
python manage.py seed_data            # seed roles, permissions, categories, admin user
python manage.py runserver 8000       # start Django dev server
```

### Frontend (run from `FE/`)
```bash
npm install                        # install deps
npm run dev                        # start Vite dev server (port 5173, proxies /api to :8000)
npm run build                      # production build
npx tsc --noEmit                   # type-check without building
```

## Architecture

### Backend (`BE/`) — Django + DRF

Three Django apps:
- **accounts** — Custom User model, Role/Permission models, JWT auth (PyJWT), registration/login APIs, user/role management ViewSets
- **transactions** — Transaction and Category models, CRUD ViewSet with django-filter, CSV export
- **analytics** — Read-only API views for summary, category breakdown, monthly totals, recent activity (all use ORM aggregation)

### Auth System

JWT authentication via custom middleware + DRF authentication bridge:
1. `BE/accounts/middleware.py` — `JWTAuthMiddleware` decodes Bearer token, sets `request.user`. Skips `/api/accounts/login/` and `/api/accounts/register/`.
2. `BE/accounts/authentication.py` — `JWTAuthentication` bridges middleware-set user into DRF's request system.
3. `BE/accounts/utils.py` — `generate_tokens()` creates access (1h) and refresh (7d) JWT tokens.

### Permission System

Single permission class: `BE/accounts/permissions.py` → `RolePermission`

- Each ViewSet sets `permission_resource = 'resource_name'` (e.g., `'transactions'`)
- DRF action maps to permission action: list/retrieve→view, create→create, update/partial_update→update, destroy→delete
- Required permission string: `{resource}.{action}` (e.g., `transactions.view`)
- Wildcard support: `{resource}.*` grants all actions on that resource
- Permission check: `User.has_perm_code()` queries through User→Roles→Permissions

### Default Roles (seeded via `python manage.py seed_data`)
- **viewer** — transactions.view, categories.view
- **analyst** — transactions.view, categories.view, analytics.view
- **admin** — all resources via wildcards (transactions.*, categories.*, analytics.*, users.*, roles.*)

Admin credentials: `admin` / `admin123`

### Data Scoping
- Regular users see only their own transactions/analytics
- Admin users (those with `users.view` permission) see all data, with optional `?user_id=` filter

### Frontend (`FE/`) — React + Tailwind + shadcn/ui

Vite dev server proxies `/api` requests to Django backend on port 8000.

Key files:
- `FE/src/lib/api.ts` — API helper with automatic token refresh and auth header injection
- `FE/src/context/AuthContext.tsx` — Auth state provider, exposes `useAuth()` hook
- `FE/src/pages/` — Login, Register, Dashboard, Transactions (CRUD + filters + pagination), AdminPanel (user/role management)

### API Endpoints
- `POST /api/accounts/register/`, `POST /api/accounts/login/`, `POST /api/accounts/refresh/` — public auth
- `GET /api/accounts/me/` — current user profile
- `/api/accounts/users/` — user CRUD (admin), `POST .../users/{id}/assign_roles/`
- `/api/accounts/roles/` — role CRUD (admin), `GET /api/accounts/permissions/`
- `/api/transactions/` — transaction CRUD with filters (type, category, date_from, date_to, amount_min, amount_max, search, ordering)
- `GET /api/transactions/export/csv/` — CSV export
- `/api/categories/` — category CRUD
- `/api/analytics/summary/`, `/api/analytics/category-breakdown/`, `/api/analytics/monthly-totals/`, `/api/analytics/recent-activity/`
