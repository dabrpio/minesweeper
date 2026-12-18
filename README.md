# Minesweeper (AI-Coordinated Fullstack Project)

Browser-based **Minesweeper** built as the foundation of a long-lived product using **React + TypeScript (zero UI component libraries)**, **Python + Django + DRF**, and **PostgreSQL**, developed through a **Spec-Driven, Guardrailed AI Engineering Workflow**.

## Features

- **Account System**: Username & password registration, login, logout, and session persistence via Django `HttpOnly` cookies + CSRF protection.
- **Three Difficulty Levels**:
  - **Easy**: `5×5`, `3` mines
  - **Medium**: `10×10`, `16` mines
  - **Hard**: `15×15`, `45` mines
- **Standard Minesweeper Rules**: First click guaranteed safe, iterative flood-fill on `0`-adjacent cells, right-click 2-state flagging, monotonic client timer (`performance.now()`), and win/loss detection — implemented as a pure, framework-free TypeScript domain engine.
- **Top-5 Leaderboard**: Displays the 5 fastest **distinct players** separately for each board size (`5×5`, `10×10`, `15×15`), auto-refreshed after every win via TanStack Query cache invalidation.
- **Custom UI (Zero UI Libraries)**: Custom CSS custom properties (`frontend/src/index.css`), scoped CSS Modules, and inline SVGs inspired by [docs/design/reference-board.png](docs/design/reference-board.png).

---

## Running the Project

### Option 1: Docker Compose (Recommended — PostgreSQL + Django + React)

```bash
docker compose up --build
```

- Open the app at **http://localhost:5173**
- PostgreSQL 16 runs in the `db` service; Django runs database migrations automatically on startup and serves `/api/` behind Nginx same-origin.
- Stop & clean up with:

```bash
docker compose down
```

### Option 2: Local Development (without Docker)

**Backend (Django + DRF):**

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements-dev.txt
backend/.venv/bin/python backend/manage.py migrate
backend/.venv/bin/python backend/manage.py runserver 8000
```

*(Set `DATABASE_URL=postgres://user:pass@localhost:5432/minesweeper` to target a local PostgreSQL instance; defaults to local SQLite for quick standalone dev runs.)*

**Frontend (React + Vite):**

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

- Open **http://localhost:5173** (Vite proxies `/api/*` to `http://localhost:8000`).

### Automated Verification Harness

Run all static checks, forbidden UI-library policy audit, backend `pytest`, and frontend `vitest` in one command:

```bash
bash scripts/verify.sh --all
```

---

## AI Collaboration & Engineering Artifacts

- **Workflow & Operating Model (Human vs. Agent RACI)**: [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md)
- **Root & Scoped Agent Rules**: [AGENTS.md](AGENTS.md), [backend/AGENTS.md](backend/AGENTS.md), [frontend/AGENTS.md](frontend/AGENTS.md)
- **Antigravity Skills & Lifecycle Hooks**: `.agents/skills/` & `.agents/hooks.json`
- **Approved Specification**: [docs/specs/001-minesweeper-mvp.md](docs/specs/001-minesweeper-mvp.md)
- **Architecture Decision Records**: [ADR-0001](docs/adr/0001-pure-domain-minesweeper-engine.md), [ADR-0002](docs/adr/0002-session-auth-and-client-timer-trust-model.md), [ADR-0003](docs/adr/0003-custom-css-design-token-system.md)
- **Independent Verification Report (RTM)**: [docs/reviews/001-minesweeper-mvp-review.md](docs/reviews/001-minesweeper-mvp-review.md)
- **Exported AI Agent Sessions**: `docs/sessions/`
- **Visual Design Reference**: [docs/design/reference-board.png](docs/design/reference-board.png)

## Time Spent

Total time spent: **~1 hour 45 minutes** (well within the 3-hour budget). See the phase-by-phase breakdown in [docs/TIME_LOG.md](docs/TIME_LOG.md).
