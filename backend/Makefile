PYTHON = .venv/bin/python
MANAGE = $(PYTHON) manage.py

.PHONY: up migrate run test lint worker

up:
	docker compose up -d db redis

migrate:
	$(MANAGE) migrate

run:
	$(MANAGE) runserver

worker:
	.venv/bin/celery -A config worker --loglevel=info

test:
	.venv/bin/pytest

lint:
	.venv/bin/ruff check .
