---
name: implement-feature
description: >-
  Use this skill in Phase 2 (Implementation) when implementing an APPROVED
  specification from docs/specs/ using Red-Green-Refactor TDD in dependency-ordered
  vertical slices.
---

# Implement-Feature Skill (Phase 2: Spec-Driven TDD Implementation)

Execute an approved specification slice-by-slice with zero scope creep and full requirement traceability.

## Preconditions

1. Locate the target spec in `docs/specs/` and verify its frontmatter has `status: APPROVED`.
   - If no approved spec exists, **stop** and instruct the user to run `/spec-plan` first.
2. Create or switch to a feature branch (`git checkout -b feat/<feature-slug>`) if currently on `main`.

## Execution Loop (Per Vertical Slice)

Repeat for each slice in the spec's ordered checklist:

1. **Load Scoped Context**
   - Read the slice's `REQ-*` IDs, API/data contracts, and relevant ADRs in `docs/adr/`.
   - When scaffolding `backend/` or `frontend/` for the first time, create `backend/AGENTS.md` and `frontend/AGENTS.md` with stack-specific conventions (Django/DRF/Postgres rules vs. React/TypeScript/CSS-token rules).
2. **Red (Write Failing Tests First)**
   - Write unit/integration tests referencing the exact `REQ-*` IDs in test names or docstrings (e.g., `test_req_auth_01_register_creates_user`, `it("REQ-GAME-02: first click is never a mine")`).
   - Run the targeted test command to confirm the new tests fail for the expected reason.
3. **Green (Minimal Clean Implementation)**
   - Implement only what is required to satisfy the slice's `REQ-*` IDs and acceptance criteria.
   - Frontend: strictly pure React + TypeScript + custom CSS Modules / CSS custom properties (no UI component libraries; `PreToolUse` hook enforces this).
   - Follow `docs/design/reference-board.png` for visual fidelity.
4. **Refactor & Fast Verification**
   - Clean up duplication while keeping tests green.
   - Run `bash scripts/verify.sh --fast` and fix any lint, type, or test failures.
5. **Slice Checkpoint**
   - Check off completed items in the spec's Vertical Slice Checklist.
   - Commit the slice atomically using Conventional Commits (`feat(engine): ...`, `feat(api): ...`, `feat(ui): ...`).

## Completion

When all slices are implemented and `bash scripts/verify.sh --all` passes, hand off to `/verify-spec` for 4-layer independent verification.
