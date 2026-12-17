# AI-Coordinated Engineering Workflow

This repository demonstrates a **Spec-Driven, Guardrailed AI Engineering Workflow** built on Antigravity's native customization system (**Rules**, **Skills**, **Lifecycle Hooks**, and **Independent Subagent Verification**).

The core philosophy: **the human owns product intent, architectural trade-offs, and approval gates; the AI owns specification drafting, TDD implementation, deterministic verification, and compliance auditing.**

---

## Workflow Architecture

```mermaid
flowchart LR
    A["Phase 1: /spec-plan"] -->|"Approved Spec (REQ-* IDs)\n& ADRs"| B["Phase 2: /implement-feature"]
    B -->|"TDD Vertical Slices\n+ PreToolUse Guardrails"| C["Stop Hook\n(Fast Quality Gate)"]
    C -->|"Fails -> Force Continue"| B
    C -->|"Passes"| D["Phase 3: /verify-spec"]
    D --> D1["Layer 1: Static & UI-Lib Audit"]
    D --> D2["Layer 2: pytest & Vitest"]
    D --> D3["Layer 3: Live Browser E2E"]
    D --> D4["Layer 4: Fresh-Context\nSpec Reviewer (RTM)"]
    D1 & D2 & D3 & D4 --> E["Phase 4: /open-pr\n& /export-session"]
```

---

## Human vs. Agent Responsibilities

| Phase | Human (Tech Lead / Product Owner) | AI Agent (Implementer & Auditor) |
| :--- | :--- | :--- |
| **1. `/spec-plan`** | Define product intent, answer design trade-off questions, review & explicitly approve the spec (`status: APPROVED`) and ADRs. | Interview the human on ambiguities, draft `docs/specs/NNN-*.md` with `REQ-*` IDs, Given/When/Then acceptance criteria, API/DB contracts, and `docs/adr/NNNN-*.md`. |
| **2. `/implement-feature`** | Hands-off unless the agent surfaces a genuine spec ambiguity or blocker. | Write failing tests tagged with `REQ-*` IDs, implement clean code in vertical slices, follow Conventional Commits, obey `PreToolUse` & `Stop` hook guardrails. |
| **3. `/verify-spec`** | Spot-check live UI if desired and review any flagged findings. | Run `scripts/verify.sh` (static + unit/integration), run live Browser E2E via the `browser` subagent (comparing visually to `docs/design/reference-board.png`), and invoke a fresh-context Reviewer subagent to produce the Requirement Traceability Matrix (`docs/reviews/`). |
| **4. `/open-pr` & `/export-session`** | Review the PR (focusing on flagged high-risk areas like auth & score integrity) and merge. | Open the PR via `gh` using `.github/pull_request_template.md`, export redacted session transcripts to `docs/sessions/`, and update `docs/TIME_LOG.md`. |

---

## Antigravity Customization Layers

1. **Hierarchical Always-On Rules (`AGENTS.md`, `backend/AGENTS.md`, `frontend/AGENTS.md`)**
   - Root `AGENTS.md` stays concise (tech stack, hard constraints, workflow, Conventional Commits).
   - Stack-specific conventions live in `backend/AGENTS.md` and `frontend/AGENTS.md` so Antigravity loads them progressively only when working inside those directories.

2. **Progressive-Disclosure Skills (`.agents/skills/`)**
   - `/spec-plan` — Requirements extraction, targeted design interview, `REQ-*` spec & ADR authoring.
   - `/implement-feature` — Red-Green-Refactor TDD vertical slices strictly bounded by an `APPROVED` spec.
   - `/verify-spec` — 4-layer verification culminating in an independent fresh-context Spec Compliance Reviewer.
   - `/open-pr` — Structured PR creation via `gh` following `.github/pull_request_template.md`.
   - `/export-session` — Secret-redacted Markdown export of Antigravity transcripts to `docs/sessions/`.

3. **Deterministic Lifecycle Hooks (`.agents/hooks.json`)**
   - **`SessionStart`** (`session_start.py`): Injects current branch, dirty state, active specs, and hard constraints once at startup.
   - **`PreToolUse`** (`pre_tool_guard.py`): Hard-blocks (`decision: "deny"`) installing or editing `package.json` with forbidden React UI component libraries (`@mui/*`, `antd`, `@chakra-ui/*`, `@mantine/*`, `@radix-ui/*`, `shadcn`, etc.) and destructive shell commands.
   - **`Stop`** (`stop_quality_gate.py`): Automatically runs `scripts/verify.sh --fast` whenever `backend/` or `frontend/` has uncommitted changes, forcing the agent to fix failures (`decision: "continue"`) before completing a turn (guarded by `continuationActive` to prevent loops).

4. **Local ↔ CI Parity (`.github/workflows/ci.yml`)**
   - GitHub Actions runs the exact same `scripts/verify.sh` checks on every push and PR, backed by a real `postgres:16` service container.

---

## Working Artifacts Directory Map

- `docs/assignment.md` — Original recruitment assignment
- `docs/design/reference-board.png` — Visual design reference for the custom CSS Minesweeper UI
- `docs/specs/` — Approved feature specifications with `REQ-*` IDs
- `docs/adr/` — Architecture Decision Records
- `docs/reviews/` — Independent Requirement Traceability Matrix (RTM) verification reports
- `docs/sessions/` — Exported, redacted AI agent session transcripts
- `docs/TIME_LOG.md` — Transparent time breakdown against the 3-hour budget
