# Minesweeper (AI-Coordinated Fullstack Project)

Browser-based Minesweeper built as the foundation of a long-lived product using **React + TypeScript (zero UI component libraries)**, **Python + Django**, and **PostgreSQL**, developed through a **Spec-Driven, Guardrailed AI Engineering Workflow**.

## AI Collaboration & Engineering Setup

- **Workflow & Operating Model**: [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md)
- **Always-On Agent Rules**: [AGENTS.md](AGENTS.md)
- **Antigravity Skills & Hooks**: `.agents/skills/` & `.agents/hooks.json`
- **Specifications**: `docs/specs/`
- **Architecture Decision Records**: `docs/adr/`
- **Independent Verification Reports (RTM)**: `docs/reviews/`
- **Exported AI Agent Sessions**: `docs/sessions/`
- **Design Reference**: [docs/design/reference-board.png](docs/design/reference-board.png)

## Time Spent

See the detailed breakdown in [docs/TIME_LOG.md](docs/TIME_LOG.md) *(currently in progress; updated after each phase)*.

## Running the Project

> Application scaffolding (`docker-compose.yml`, `backend/`, `frontend/`) will be added in Phase 1–2 via `/spec-plan` and `/implement-feature`.

### Verification Harness

```bash
bash scripts/verify.sh --all
```
