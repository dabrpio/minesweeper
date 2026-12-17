---
name: verify-spec
description: >-
  Use this skill in Phase 3 (Verification) to validate that an implementation
  matches its approved specification across all 4 layers: static/policy audit,
  automated tests, live Browser E2E, and an independent fresh-context Spec
  Reviewer subagent producing a Requirement Traceability Matrix.
---

# Verify-Spec Skill (Phase 3: 4-Layer Independent Verification)

Prove that every `REQ-*` ID in the approved spec is implemented, tested, visually verified, and independently audited.

## Layer 1 — Static Analysis & Policy Audit

Run:
```bash
bash scripts/verify.sh --static
```
Confirm zero errors across:
- Forbidden React UI component library audit (`frontend/package.json` & imports)
- Backend linting (`ruff`) and Django system checks
- Frontend linting (`eslint`) and TypeScript strict check (`tsc --noEmit`)

## Layer 2 — Automated Test Suites

Run:
```bash
bash scripts/verify.sh --test
```
Record exact pass/fail counts for backend (`pytest`) and frontend (`vitest`).

## Layer 3 — Live Browser E2E & Visual Fidelity

1. Ensure the full stack is running (via `docker compose up -d` or local backend + frontend dev servers).
2. Delegate end-to-end verification to Antigravity's `browser` subagent with a clear completion checklist covering:
   - Account registration, login, logout, and invalid-credential handling
   - Starting and playing all 3 difficulties (`5x5 / 3`, `10x10 / 16`, `15x15 / 45`), left-click reveal, right-click flag, win/loss states, and timer behavior
   - Leaderboard displaying top 5 fastest players separately per difficulty
   - Zero console errors and zero failed network requests (except intentional negative auth tests)
   - Visual comparison against `docs/design/reference-board.png` (green top bar, alternating grass/earth checkerboards, color-coded numbers, red flag)

## Layer 4 — Independent Fresh-Context Spec Audit (RTM)

Do **not** grade your own homework. Invoke the `research` subagent with a fresh context (`Role: "Spec Compliance Reviewer"`):
- Provide ONLY:
  1. Path to the approved spec (`docs/specs/<feature>.md`)
  2. Output of `git diff main...HEAD --stat` (and instruct it to inspect the relevant implementation & test files directly)
  3. Exact results from Layers 1, 2, and 3
- Instruct the reviewer to independently verify every `REQ-*` ID and return a completed **Requirement Traceability Matrix (RTM)** following `docs/templates/REVIEW_TEMPLATE.md`, marking each requirement `PASS`, `PARTIAL`, or `FAIL` with exact file/line and test references.

## Sign-Off Gate

1. Save the reviewer's report to `docs/reviews/<feature>-review.md`.
2. If **any** `REQ-*` is `PARTIAL` or `FAIL`, fix the gaps and re-run the affected verification layers until 100% of requirements are `PASS`.
3. Commit the signed review report (`docs(review): add verification report for <feature>`) and proceed to `/open-pr`.
