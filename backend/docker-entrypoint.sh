#!/usr/bin/env sh
set -e

if [ "${DJANGO_RUN_MIGRATIONS:-false}" = "true" ]; then
  echo "▶ Running database migrations…"
  python manage.py migrate --noinput
  echo "✓ Migrations complete."
fi

exec "$@"
