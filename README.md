# Finance Tracker

## Project Overview

Python-based finance tracking system with Django REST Framework backend and React frontend. Role-based access control with JWT authentication. Users can manage income/expense transactions with filtering, analytics, and CSV export.

## Setup

### Backend (run from `BE/`)
```bash
uv venv .venv
source .venv/bin/activate
uv pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data
python manage.py runserver 8000
```

### Frontend (run from `FE/`)
```bash
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and proxies `/api` to Django on port 8000.

### Seeded Users

| User | Password | Role |
|------|----------|------|
| `admin` | `admin123` | Admin |
| `analyst_user` | `analyst123` | Analyst |
| `viewer_user` | `viewer123` | Viewer |

50 dummy transactions are seeded across Jan–Apr 2026.

## Architecture

### Backend (`BE/`) — Django + DRF + SQLite

Three Django apps:
- **accounts** — Custom User model, Role/Permission models, JWT auth (PyJWT), user/role management ViewSets
- **transactions** — Transaction and Category models, CRUD ViewSet with django-filter, CSV export
- **analytics** — Summary, category breakdown, monthly totals, recent activity (ORM aggregation with `Sum`, `Count`, `TruncMonth`)

### Auth System

JWT authentication via custom middleware + DRF authentication bridge:
1. `accounts/middleware.py` — `JWTAuthMiddleware` decodes Bearer token from `Authorization` header, sets `request.user`. Public paths (`/login/`, `/register/`) are skipped.
2. `accounts/authentication.py` — `JWTAuthentication` bridges the middleware-set user into DRF's request system.
3. `accounts/utils.py` — `generate_tokens()` creates access (1h) and refresh (7d) JWT tokens using PyJWT.

### Permission System

Single permission class: `accounts/permissions.py` → `RolePermission`

- Each ViewSet sets `permission_resource` (e.g., `'transactions'`)
- DRF actions map to permissions: list/retrieve → `view`, create → `create`, update/partial_update → `update`, destroy → `delete`
- Permission format: `{resource}.{action}` (e.g., `transactions.view`)
- Wildcard: `{resource}.*` grants all actions on that resource
- Check: `User.has_perm_code()` queries through User → Roles → Permissions

### Roles

| Role | Permissions | Description |
|------|------------|-------------|
| **Viewer** | `transactions.view`, `categories.view`, `analytics.view` | View-only access to records and analytics |
| **Analyst** | `transactions.*` (CRUD), `categories.view`, `analytics.view` | Can create/edit/delete own transactions + view analytics |
| **Admin** | `transactions.*`, `categories.*`, `analytics.*`, `users.*`, `roles.*` | Full access including user and role management |

### Data Scoping
- All authenticated users can view all transactions and analytics
- Users can only update/delete their own transactions (unless admin)
- Admin can manage all records, users, and roles

### Frontend (`FE/`) — React + TypeScript + Tailwind + shadcn/ui

Pages:
- **Login / Register** — JWT auth with token stored in localStorage
- **Dashboard** — Summary cards, recent activity, monthly totals, category breakdown (viewers see a simplified transaction list)
- **Transactions** — Full CRUD with filters (type, category, date range), pagination, CSV export. Create/edit/delete buttons hidden for viewer role.
- **Admin Panel** — User management (create, assign roles, deactivate) and role management (create with permission selection, delete). Only visible to admin.

### API Endpoints

**Auth (public)**
- `POST /api/accounts/register/`
- `POST /api/accounts/login/`
- `POST /api/accounts/refresh/`

**User**
- `GET /api/accounts/me/`
- `/api/accounts/users/` — CRUD (admin)
- `POST /api/accounts/users/{id}/assign_roles/`
- `/api/accounts/roles/` — CRUD (admin)
- `GET /api/accounts/permissions/`

**Transactions**
- `/api/transactions/` — CRUD with filters: `type`, `category`, `date_from`, `date_to`, `amount_min`, `amount_max`, `search`, `ordering`
- `GET /api/transactions/export/csv/`
- `/api/categories/` — CRUD

**Analytics**
- `GET /api/analytics/summary/`
- `GET /api/analytics/category-breakdown/`
- `GET /api/analytics/monthly-totals/`
- `GET /api/analytics/recent-activity/`
