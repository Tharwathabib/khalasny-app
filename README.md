# Khalasny

Home-services marketplace for Egypt — connecting customers with verified tradespeople (plumbing, electrical, carpentry, cleaning).

## Monorepo layout

```
khalasny/
├─ backend/    # Django 5 + Django REST Framework (Python)
├─ mobile/     # React Native via Expo (TypeScript)
├─ infra/      # Terraform — AWS infrastructure as code
├─ docs/       # Build plan, PRD, runbook, decisions log
└─ .github/    # CI/CD workflows (GitHub Actions)
```

## Stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Backend  | Django 5, Django REST Framework, Gunicorn |
| Database | PostgreSQL 16 (AWS RDS in production, Docker locally) |
| Mobile   | React Native (Expo managed), EAS Build/Submit |
| Infra    | AWS App Runner / ECS · RDS · S3 · CloudFront · Secrets Manager |
| IaC      | Terraform                               |
| CI/CD    | GitHub Actions                          |

## Getting started

See [`backend/README.md`](backend/README.md) and [`mobile/README.md`](mobile/README.md) for per-app setup instructions.

See [`docs/`](docs/) for the full build plan, API reference, and runbook.
