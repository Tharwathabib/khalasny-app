# Khalasny — Backend

Django 5 + Django REST Framework API.

## Quick start

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements/dev.txt
cp .env.example .env          # then fill in your values
make up                        # start Postgres in Docker
make migrate
make run                       # http://localhost:8000
```

## Makefile targets

| Command       | What it does                     |
|---------------|----------------------------------|
| `make up`     | Start Postgres 16 via Docker     |
| `make migrate`| Apply all pending migrations     |
| `make run`    | Run dev server on port 8000      |
| `make test`   | Run pytest suite                 |
| `make lint`   | Run ruff linter                  |

## Key URLs

| URL                   | Description                        |
|-----------------------|------------------------------------|
| `/api/health/`        | Health check → `{"status":"ok"}`   |
| `/api/docs/`          | Swagger UI (drf-spectacular)       |
| `/api/schema/`        | Raw OpenAPI schema                 |
| `/admin/`             | Django admin (staff only)          |
| `/api/auth/signup/`   | Register customer or tasker        |
| `/api/auth/login/`    | JWT login                          |
| `/api/taskers/`       | Browse verified taskers            |
| `/api/bookings/`      | Create / list bookings             |

## Creating ops staff accounts

Admin access requires `is_staff=True`. There are two ways:

**1. Superuser (full access — for founders/tech leads only):**
```bash
source .venv/bin/activate
cd backend
python manage.py shell -c "
from accounts.models import User
User.objects.create_superuser(phone='01012345678', password='CHANGE_ME', name='Admin')
"
```

**2. Ops staff (admin access, no superuser powers — for ops team):**
```bash
python manage.py shell -c "
from accounts.models import User
User.objects.create_user(
    phone='01099999999', password='CHANGE_ME', name='Ops Agent',
    is_staff=True
)
"
```
Then grant the staff user specific permissions in the admin under
`/admin/auth/group/` or directly on the user object.

## Admin ops console

| Section              | What you can do                                               |
|----------------------|---------------------------------------------------------------|
| **Tasker Profiles**  | Filter by "Pending verification", bulk-verify, add doc notes  |
| **Bookings**         | Filter by status/trade/date, cancel & flag for dispute        |
| **Users**            | Search by phone/name, manage roles and verification status    |

All verification and dispute actions are audit-logged in Django's admin history
(`/admin/admin/logentry/`).

## Settings

Settings are split into three modules:

| Module                        | Used when          |
|-------------------------------|--------------------|
| `config/settings/base.py`     | Always             |
| `config/settings/dev.py`      | Local development  |
| `config/settings/prod.py`     | Production         |

Set `DJANGO_SETTINGS_MODULE=config.settings.prod` in production.
All secrets are read from environment variables — never hardcode them.
See `.env.example` for the full list.
