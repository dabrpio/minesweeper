---
status: APPROVED
feature: minesweeper-mvp
owner: piotr
date: 2026-12-18
---

# Specification: Minesweeper MVP

## 1. Goal & Context

Build a browser-based **Minesweeper** web application engineered as the foundation of a long-lived product using **React + TypeScript (zero UI component libraries)**, **Python + Django + DRF**, and **PostgreSQL**, packaged for one-command execution via Docker Compose.

Visual design is anchored to `docs/design/reference-board.png` (Google Minesweeper aesthetic: dark green header bar, alternating lawn-green unrevealed checkerboard, alternating warm-sand revealed checkerboard with crisp green edge contours, bold color-coded numbers, and red flag SVG).

Related Architecture Decision Records:
- [ADR-0001: Pure Domain Minesweeper Engine](../adr/0001-pure-domain-minesweeper-engine.md)
- [ADR-0002: Django Session Auth & Client-Timer Trust Model](../adr/0002-session-auth-and-client-timer-trust-model.md)
- [ADR-0003: Custom CSS Design-Token System Without UI Libraries](../adr/0003-custom-css-design-token-system.md)

---

## 2. Requirements & Acceptance Criteria

### Infrastructure & Environment (`REQ-INFRA-*`)

| REQ ID | Domain | Requirement | Acceptance Criteria (Given / When / Then) | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-INFRA-01` | Infra | Reproducible Docker Compose stack | **Given** Docker & Docker Compose are installed **When** running `docker compose up --build` **Then** PostgreSQL (`postgres:16-alpine`), Django backend, and React frontend start cleanly, migrations run automatically, and the app is reachable at `http://localhost:5173` (or configured port) with `/api/` proxied same-origin to Django. | `static`, `browser-e2e` |
| `REQ-INFRA-02` | Infra | Scoped subdirectory rules | **Given** `backend/` and `frontend/` are scaffolded **When** agents work in either directory **Then** `backend/AGENTS.md` and `frontend/AGENTS.md` exist with stack-specific conventions and `bash scripts/verify.sh --all` runs Ruff, Django check, pytest, ESLint, `tsc --noEmit`, Vitest, and the forbidden UI library audit. | `static`, `pytest`, `vitest` |

### Authentication & Accounts (`REQ-AUTH-*`)

| REQ ID | Domain | Requirement | Acceptance Criteria (Given / When / Then) | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-AUTH-01` | Auth | Account registration (username + password) | **Given** an unauthenticated visitor **When** they submit a valid unique `username` (3–30 chars, `[a-zA-Z0-9_-]`) and `password` (≥ 8 chars) to `POST /api/auth/register/` **Then** Django creates a user with a salted password hash (never plaintext), starts an `HttpOnly` session, and returns `201 Created` with `{ id, username }`. Duplicate usernames or invalid inputs return `400 Bad Request` with field errors. | `pytest`, `browser-e2e` |
| `REQ-AUTH-02` | Auth | Login with username & password | **Given** an existing account **When** submitting valid credentials to `POST /api/auth/login/` **Then** Django authenticates the user, sets an `HttpOnly` session cookie, and returns `200 OK` with `{ id, username }`. Invalid credentials return `401 Unauthorized` without revealing whether the username exists. | `pytest`, `browser-e2e` |
| `REQ-AUTH-03` | Auth | Session inspection & logout | **Given** a logged-in user **When** calling `GET /api/auth/me/` **Then** `200 OK` returns `{ id, username }`. **When** calling `POST /api/auth/logout/` **Then** the session is invalidated (`200 OK`) and subsequent `GET /api/auth/me/` returns `401 Unauthorized`. | `pytest`, `browser-e2e` |
| `REQ-AUTH-04` | Auth | Account required to play & submit scores | **Given** an unauthenticated visitor **When** accessing protected API endpoints (`POST /api/scores/`, `GET /api/leaderboard/`) **Then** the API returns `401`/`403`. **When** visiting the web app unauthenticated **Then** only the Login/Register view is shown until signed in. | `pytest`, `vitest`, `browser-e2e` |

### Pure Minesweeper Domain Engine (`REQ-GAME-*`)

| REQ ID | Domain | Requirement | Acceptance Criteria (Given / When / Then) | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-GAME-01` | Game | Three exact difficulty presets | **Given** the game engine **When** initializing each preset **Then** `easy` creates a `5×5` grid with `3` mines, `medium` creates a `10×10` grid with `16` mines, and `hard` creates a `15×15` grid with `45` mines. | `vitest` |
| `REQ-GAME-02` | Game | First-click safety & mine placement | **Given** a fresh `idle` board **When** the player reveals any initial cell `(r, c)` **Then** mines are placed deterministically (via injectable RNG) such that `(r, c)` is **never** a mine, total mine count matches the preset, adjacent mine counts (`0..8`) are computed accurately, and game status transitions to `playing`. | `vitest` |
| `REQ-GAME-03` | Game | Left-click reveal & zero flood-fill | **Given** a `playing` board **When** revealing an unrevealed, unflagged cell with `0` adjacent mines **Then** all connected `0`-cells and their bordering numbered cells are revealed automatically. Revealing a flagged cell is a no-op. Chording on already-revealed numbers is **not** enabled (no-op). | `vitest` |
| `REQ-GAME-04` | Game | Right-click flag toggling | **Given** an `idle` or `playing` board **When** toggling a flag on an unrevealed cell **Then** it switches between `flagged` and `unflagged` (2-state only, no `?`), and remaining mine counter equals `totalMines - flaggedCount`. Flagging an already-revealed cell is a no-op. | `vitest` |
| `REQ-GAME-05` | Game | Loss & win detection | **Given** a `playing` board **When** the player reveals a cell containing a mine **Then** status becomes `lost`, all mines are revealed (identifying the clicked mine and misflagged cells), and further board moves are ignored. **When** all `rows * cols - totalMines` safe cells are revealed **Then** status becomes `won`, remaining mines are marked flagged, and further moves are ignored. | `vitest` |
| `REQ-GAME-06` | Game | Monotonic client timer & reset | **Given** a fresh board **When** rendered in `idle` state **Then** timer displays `000`. **When** the first cell is revealed **Then** elapsed time is tracked using monotonic `performance.now()` (unaffected by network latency) and freezes immediately on `won` or `lost`. Changing difficulty or clicking New Game resets board and timer to `idle` / `000`. | `vitest`, `browser-e2e` |

### Scores & Top-5 Leaderboard (`REQ-RANK-*`)

| REQ ID | Domain | Requirement | Acceptance Criteria (Given / When / Then) | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-RANK-01` | Ranking | Score submission on win | **Given** an authenticated user who wins a game **When** `POST /api/scores/` is called with `{ difficulty, duration_ms }` **Then** Django validates `difficulty ∈ {easy, medium, hard}` and `1 <= duration_ms <= 86400000`, persists a `GameScore` row in PostgreSQL, and returns `201 Created` with the saved score and `is_personal_best: bool`. Invalid payloads return `400 Bad Request`. | `pytest`, `browser-e2e` |
| `REQ-RANK-02` | Ranking | Top-5 fastest distinct players per difficulty | **Given** multiple players and multiple scores across difficulties in PostgreSQL **When** calling `GET /api/leaderboard/` (or `GET /api/leaderboard/?difficulty=easy`) **Then** each difficulty returns at most **5 entries**, containing each player's **single fastest time** (distinct users), ordered by `duration_ms ASC`, tie-broken by earliest `created_at ASC`. | `pytest`, `browser-e2e` |

### Presentation & Custom UI (`REQ-UI-*`)

| REQ ID | Domain | Requirement | Acceptance Criteria (Given / When / Then) | Verification Method |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-UI-01` | UI | Zero UI component libraries | **Given** `frontend/package.json` and `frontend/src/` **When** running the policy audit **Then** zero UI component libraries are installed or imported; all styling uses custom CSS Modules and CSS custom properties in `frontend/src/index.css`. | `static` |
| `REQ-UI-02` | UI | Visual fidelity to reference board | **Given** the logged-in game view **When** inspecting the board against `docs/design/reference-board.png` **Then** the header bar is `#4A752C` with white difficulty dropdown, red flag SVG + remaining mine count, stopwatch SVG + `000` timer, and reset control; unrevealed tiles form a `#AAD751`/`#A2D149` checkerboard; revealed tiles form a `#E5C29F`/`#D7B899` checkerboard with `#87AF3A` borders along unrevealed neighbors; numbers `1..8` use distinct classic colors. | `vitest`, `browser-e2e` |
| `REQ-UI-03` | UI | Two-state layout & live leaderboard panel | **Given** an unauthenticated user **When** opening the app **Then** a clean Login/Register card is rendered. **Given** an authenticated user **When** playing **Then** a slim top user bar (username + Logout) sits above a responsive layout showing the Minesweeper board alongside the Top-5 Leaderboard panel (side-by-side on desktop, stacked on mobile) with tabs for `5×5`, `10×10`, and `15×15` synced to the selected difficulty and auto-refreshed immediately after winning via TanStack Query cache invalidation (`queryClient.invalidateQueries({ queryKey: ['leaderboard'] })`). | `vitest`, `browser-e2e` |
| `REQ-UI-04` | UI | Clear game outcome & error feedback | **Given** a finished game (`won` or `lost`) **Then** a clear outcome banner/overlay displays result, formatted completion time (e.g., `12.4s`), personal-best badge if applicable, and a "Play Again" button. API/auth errors surface readable inline messages with zero unhandled console errors. | `vitest`, `browser-e2e` |

---

## 3. Data Models & Persistence (PostgreSQL)

### `auth_user` (Django built-in `User`)
- Uses Django's built-in `User` model (`id`, `username` unique, `password` PBKDF2-SHA256 hash, `date_joined`).

### `game_scores` (`GameScore` model in `scores` app)

| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `BigAutoField` | Primary key |
| `user_id` | `ForeignKey(User)` | `on_delete=CASCADE`, indexed |
| `difficulty` | `CharField(max_length=10)` | Choices: `easy`, `medium`, `hard` |
| `duration_ms` | `PositiveIntegerField` | CheckConstraint: `duration_ms >= 1` and `duration_ms <= 86400000` |
| `created_at` | `DateTimeField` | `auto_now_add=True` |

**Indexes:**
- `idx_score_diff_user_dur`: `(difficulty, user_id, duration_ms, created_at)` — accelerates per-player personal-best aggregation.
- `idx_score_diff_dur_created`: `(difficulty, duration_ms, created_at)` — accelerates leaderboard sorting.

---

## 4. API Contracts

All API endpoints are prefixed with `/api/` and exchange `application/json`. Mutating requests (`POST`) require a valid Django CSRF token (`X-CSRFToken` header matching the `csrftoken` cookie).

| Method & Path | Auth | Request Body | Success Response | Error Responses |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/auth/csrf/` | Public | — | `200 OK` `{ "detail": "CSRF cookie set" }` (sets `csrftoken` cookie) | — |
| `POST /api/auth/register/` | Public | `{ "username": "alice", "password": "secret123" }` | `201 Created` `{ "id": 1, "username": "alice" }` | `400` `{ "errors": { "username": [...], "password": [...] } }` |
| `POST /api/auth/login/` | Public | `{ "username": "alice", "password": "secret123" }` | `200 OK` `{ "id": 1, "username": "alice" }` | `400` validation error; `401` `{ "detail": "Invalid username or password." }` |
| `POST /api/auth/logout/` | Session | — | `200 OK` `{ "detail": "Logged out" }` | `403` if missing CSRF |
| `GET /api/auth/me/` | Session | — | `200 OK` `{ "id": 1, "username": "alice" }` | `401` `{ "detail": "Authentication credentials were not provided." }` |
| `POST /api/scores/` | Session | `{ "difficulty": "easy", "duration_ms": 7420 }` | `201 Created` `{ "id": 10, "difficulty": "easy", "duration_ms": 7420, "created_at": "...", "is_personal_best": true }` | `400` invalid fields; `401`/`403` unauthenticated |
| `GET /api/leaderboard/` | Session | Query: optional `?difficulty=easy\|medium\|hard` | `200 OK` `{ "easy": [Entry], "medium": [Entry], "hard": [Entry] }` (or `{ "difficulty": "easy", "entries": [Entry] }` when filtered) | `400` invalid difficulty; `401`/`403` unauthenticated |

**Frontend Server-State Management (`@tanstack/react-query`):**
- Auth state cached under `['auth', 'me']`; login/register/logout mutations update or invalidate `['auth', 'me']`.
- Leaderboard cached under `['leaderboard']`; winning triggers a `useMutation` calling `POST /api/scores/` whose `onSuccess` calls `queryClient.invalidateQueries({ queryKey: ['leaderboard'] })`.

**Leaderboard `Entry` schema:**
```json
{
  "rank": 1,
  "username": "alice",
  "duration_ms": 7420,
  "created_at": "2026-12-18T00:05:12.345678Z"
}
```

---

## 5. Visual & UX Specification

Grounded in `docs/design/reference-board.png`:
- **Design Tokens (`frontend/src/index.css`)**:
  - `--color-header-bg: #4A752C`
  - `--color-tile-hidden-light: #AAD751`
  - `--color-tile-hidden-dark: #A2D149`
  - `--color-tile-hidden-hover: #B9E166`
  - `--color-tile-revealed-light: #E5C29F`
  - `--color-tile-revealed-dark: #D7B899`
  - `--color-tile-contour: #87AF3A`
  - `--color-flag: #E63926`
  - `--color-num-1: #1976D2`, `--color-num-2: #388E3C`, `--color-num-3: #D32F2F`, `--color-num-4: #7B1FA2`, `--color-num-5: #FF8F00`, `--color-num-6: #00838F`, `--color-num-7: #424242`, `--color-num-8: #616161`
- **Board Contour Detail**: Revealed tiles apply a crisp `2px solid var(--color-tile-contour)` border *only* on edges adjacent to an unrevealed tile, reproducing the exact Google Minesweeper grass-meets-earth cutout look.
- **Right-click UX**: Context menu (`onContextMenu`) is prevented on board tiles so right-click cleanly toggles flags.
- **Accessibility**: Semantic `<button>` elements for cells with descriptive `aria-label` (e.g., `"Row 2, Column 3, hidden"`, `"Row 2, Column 3, flagged"`, `"Row 2, Column 3, 2 adjacent mines"`).

---

## 6. Edge Cases & Security Boundaries

- **Duplicate score submissions on win**: Frontend guards submission with an idempotency flag per game instance so re-renders never double-POST the same win.
- **Flag count exceeding total mines**: Players are allowed to place more flags than mines (standard Minesweeper behavior; counter can go negative) OR capped? Counter displays `totalMines - flagsPlaced` cleanly without crashing.
- **Context menu & drag safety**: Preventing default context menu on tiles avoids accidental browser popups during fast right-clicking.
- **Password & session hygiene**: Django `AUTH_PASSWORD_VALIDATORS` enforces minimum length (8 chars); `SESSION_COOKIE_HTTPONLY = True`, `SESSION_COOKIE_SAMESITE = 'Lax'`, `CSRF_COOKIE_SAMESITE = 'Lax'`.
- **SQL & ORM safety**: All database queries use parameterized Django ORM expressions; zero raw SQL string interpolation.

---

## 7. Non-Goals (Out of Scope)

- **Anti-cheat / Server-side board verification**: Explicitly out of scope for MVP (documented in `ADR-0002` with clear evolution path to Deterministic Seed Replay or Server-Authoritative boards).
- **Chording** (clicking satisfied numbers to open neighbors) and **question-mark (`?`) flag state**: Explicitly excluded per product decision.
- **Sound effects / share button** (visible in Google's screenshot): Out of scope for MVP.
- **Email verification, password reset flows, OAuth, custom board dimensions, or multiplayer**.

---

## 8. Vertical Slice Implementation Plan

- [x] **Slice 1 — Project Scaffold, Docker Compose & Scoped Rules** (`REQ-INFRA-01`, `REQ-INFRA-02`): Django + DRF + PostgreSQL config, Vite + React + TS scaffold, `docker-compose.yml`, `.env.example`, `backend/AGENTS.md`, `frontend/AGENTS.md`, verify `scripts/verify.sh --all` runs cleanly.
- [x] **Slice 2 — Backend Auth API** (`REQ-AUTH-01`, `REQ-AUTH-02`, `REQ-AUTH-03`, `REQ-AUTH-04`): Register, login, logout, me, CSRF endpoints + `pytest` suite referencing `REQ-AUTH-*`.
- [x] **Slice 3 — Pure TypeScript Minesweeper Engine** (`REQ-GAME-01`..`REQ-GAME-06`): Framework-free domain engine (`createBoard`, `revealCell`, `toggleFlag`, `getRemainingMines`) with deterministic injectable RNG + exhaustive `vitest` suite referencing `REQ-GAME-*`.
- [ ] **Slice 4 — Backend Scores & Top-5 Leaderboard API** (`REQ-RANK-01`, `REQ-RANK-02`): `GameScore` model + migration, `POST /api/scores/`, `GET /api/leaderboard/` (distinct top-5 players per difficulty with tie-breaking) + `pytest` suite referencing `REQ-RANK-*`.
- [x] **Slice 5 — Frontend App (Auth, Board, Leaderboard & Custom CSS)** (`REQ-UI-01`..`REQ-UI-04`): API client with CSRF handling, `@tanstack/react-query` hooks (`['auth', 'me']`, `['leaderboard']`, score mutation + invalidation), Login/Register screen, Google-style Minesweeper board with `index.css` tokens & contour borders, live Top-5 Leaderboard panel + `vitest` component tests.
- [ ] **Slice 6 — Full-Stack Integration & 4-Layer Verification**: `docker compose up --build`, automated live Chrome E2E (`browser-e2e`) via Antigravity `browser` subagent, independent fresh-context Spec Reviewer RTM (`docs/reviews/001-minesweeper-mvp-review.md`), and README run instructions.
