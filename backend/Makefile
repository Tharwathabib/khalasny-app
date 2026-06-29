PYTHON = .venv/bin/python
MANAGE = $(PYTHON) manage.py

.PHONY: up migrate run test lint

up:
	docker compose up -d db

migrate:
	$(MANAGE) migrate

run:
	$(MANAGE) runserver

test:
	.venv/bin/pytest

lint:
	.venv/bin/ruff check .
