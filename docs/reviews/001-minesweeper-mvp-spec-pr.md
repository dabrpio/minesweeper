## Summary

Add the approved **Minesweeper MVP Specification** (`docs/specs/001-minesweeper-mvp.md`) and three foundational **Architecture Decision Records** (`ADR-0001`–`ADR-0003`) defining all requirements, data models, API contracts, visual design tokens, non-goals, and vertical implementation slices prior to Phase 2 (`/implement-feature`).

## Linked Artifacts

- **Specification**: `docs/specs/001-minesweeper-mvp.md` (`status: APPROVED`)
- **ADRs**:
  - `docs/adr/0001-pure-domain-minesweeper-engine.md` (`Accepted`)
  - `docs/adr/0002-session-auth-and-client-timer-trust-model.md` (`Accepted`)
  - `docs/adr/0003-custom-css-design-token-system.md` (`Accepted`)
- **Verification Report (RTM)**: N/A (Phase 1 specification PR — RTM will be produced in Phase 3 `/verify-spec`)

## Requirement Coverage (`REQ-*` IDs)

Defines all 18 traceable requirements for Minesweeper MVP:
- [x] `REQ-INFRA-01..02`: Docker Compose stack (`postgres:16-alpine` + Django + React) & scoped `AGENTS.md` rules
- [x] `REQ-AUTH-01..04`: Registration, login, logout, session/CSRF auth, account-gated gameplay & APIs
- [x] `REQ-GAME-01..06`: Pure TS Minesweeper engine (`5×5/3`, `10×10/16`, `15×15/45`), first-click safety, flood-fill, 2-state flagging, win/loss, monotonic `performance.now()` timer
- [x] `REQ-RANK-01..02`: Score submission (`POST /api/scores/`) & per-difficulty Top-5 fastest distinct players (`GET /api/leaderboard/`)
- [x] `REQ-UI-01..04`: Zero UI component libraries, `frontend/src/index.css` design tokens faithful to `docs/design/reference-board.png`, TanStack Query leaderboard cache invalidation, two-state responsive layout

## 4-Layer Verification Checklist

- [x] **Layer 1 (Static & Policy)**: `bash scripts/verify.sh --static` passed
- [ ] **Layer 2 (Automated Tests)**: N/A for spec-only PR (tests added in Phase 2)
- [ ] **Layer 3 (Live Browser E2E)**: N/A for spec-only PR (verified in Phase 3)
- [ ] **Layer 4 (Independent Spec Audit)**: N/A for spec-only PR (RTM generated in Phase 3)

## High-Risk Areas for Human Review

- **Auth & CSRF contract (`REQ-AUTH-*`, `ADR-0002`)**: Confirm Django `HttpOnly` session cookie + `X-CSRFToken` flow via same-origin `/api/` proxy.
- **Timing & anti-cheat boundary (`REQ-RANK-*`, `ADR-0002`)**: Confirm explicit MVP non-goal for anti-cheat in favor of latency-free local `performance.now()` timing, with revisit trigger documented.
- **Gameplay scope (`REQ-GAME-*`)**: Confirm exclusion of chording and `?` flag state.
