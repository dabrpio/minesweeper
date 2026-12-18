# Backend Scoped Rules (Django + DRF + PostgreSQL)

These rules apply to all work inside `backend/`.

## Architecture & Boundaries

- Keep domain apps cleanly separated:
  - `accounts/` — user registration, session login/logout, CSRF & `/me/`
  - `scores/` — `GameScore` persistence, input validation, per-difficulty Top-5 distinct-player leaderboard queries
- Use Django ORM exclusively with proper database constraints and indexes (zero raw SQL string interpolation).
- Never store plaintext passwords; always use Django's `User.objects.create_user(...)` and password validators.
- Keep views thin: validate payloads via DRF Serializers and put query/aggregation logic in dedicated service/selector modules (`scores/services.py`).

## Security & API Contracts

- Follow `docs/specs/001-minesweeper-mvp.md` and `docs/adr/0002-session-auth-and-client-timer-trust-model.md`.
- Use Django `SessionAuthentication` (`HttpOnly`, `SameSite=Lax`) with CSRF protection on all mutating endpoints.
- Never leak whether a username exists on failed login (return generic `401 Unauthorized`).

## Testing & Quality

- Enforce static typing with `mypy` (`django-stubs` + `djangorestframework-stubs` configured in `backend/pyproject.toml`).
- Write `pytest` + `pytest-django` tests referencing `REQ-*` IDs in test names/docstrings (e.g., `test_req_auth_01_register_creates_user`).
- Keep `ruff check backend`, `mypy config accounts scores`, `python manage.py check`, and `pytest -q` passing cleanly.
