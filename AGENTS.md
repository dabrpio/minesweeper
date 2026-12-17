# Minesweeper — AI-Coordinated Engineering Constitution

This repository builds a browser-based **Minesweeper** application designed as the foundation of a long-lived product. All AI agents operating in this workspace MUST follow these rules.

## 1. Tech Stack & Hard Constraints

- **Frontend**: React + TypeScript (Vite), **ZERO UI component libraries** (`@mui/*`, `antd`, `@chakra-ui/*`, `@mantine/*`, `react-bootstrap`, `semantic-ui-react`, `primereact`, `@radix-ui/*`, `shadcn`, etc. are strictly forbidden and blocked by `.agents/hooks.json`). Use custom CSS Modules + CSS custom properties (design tokens) inspired by `docs/design/reference-board.png`.
- **Backend**: Python + Django + Django REST Framework (accounts, authentication, score submission, per-difficulty top-5 leaderboard).
- **Database**: PostgreSQL (primary reproducible runtime via `docker-compose.yml` and GitHub Actions CI `postgres:16`).
- **Scoped Rules**: Once `backend/` and `frontend/` are scaffolded, create and maintain `backend/AGENTS.md` and `frontend/AGENTS.md` for stack-specific conventions so context stays lean and progressive.

## 2. Spec-Driven Workflow (Mandatory)

Never jump straight into writing production code for a feature. Follow the 4-phase lifecycle:

1. **`/spec-plan`** — Turn requirements into a versioned spec (`docs/specs/NNN-<feature>.md`) with unique `REQ-*` IDs, Given/When/Then acceptance criteria, verification methods, and concrete ADRs (`docs/adr/NNNN-<slug>.md`). **Stop and wait for explicit human approval (`status: APPROVED`)** before implementing.
2. **`/implement-feature`** — Implement the approved spec in dependency-ordered vertical slices using Red-Green-Refactor TDD. Reference `REQ-*` IDs in test names/docstrings. Keep changes strictly within spec scope.
3. **`/verify-spec`** — Run all 4 verification layers:
   - Layer 1: Static analysis, typecheck, and forbidden UI-library audit (`scripts/verify.sh --static`)
   - Layer 2: Automated backend (`pytest`) and frontend (`vitest`) test suites (`scripts/verify.sh --test`)
   - Layer 3: Live end-to-end & visual verification via Antigravity `browser` subagent (comparing against `docs/design/reference-board.png`)
   - Layer 4: Independent fresh-context Spec Reviewer subagent producing a signed Requirement Traceability Matrix in `docs/reviews/<feature>-review.md`
4. **`/open-pr`** & **`/export-session`** — Open a PR via `gh` following `.github/pull_request_template.md`, export redacted conversation transcripts to `docs/sessions/`, and update `docs/TIME_LOG.md`.

## 3. Architectural Principles

- **Pure Domain Core**: Keep Minesweeper game rules (board generation, first-click safety, flood-fill reveal, flagging, win/loss detection) in pure, framework-free TypeScript modules with 100% deterministic unit tests.
- **Explicit Boundaries**: Separate domain logic, HTTP/API transport, persistence, and presentation.
- **Security & Integrity**: Never store plaintext passwords, never commit `.env` secrets, validate all API inputs server-side, and enforce leaderboard integrity.

## 4. Git & Quality Discipline

- Use atomic **Conventional Commits**: `chore(workflow):`, `docs(spec):`, `feat(engine):`, `feat(api):`, `feat(ui):`, `test(api):`, `fix(ui):`.
- Never bypass `.agents/hooks.json` guardrails or claim completion while `scripts/verify.sh` fails.
- Every task is **Done** only when all automated checks pass and every covered `REQ-*` ID has traceable verification evidence.
