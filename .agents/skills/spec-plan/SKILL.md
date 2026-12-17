---
name: spec-plan
description: >-
  Use this skill in Phase 1 (Planning) when turning product requirements or
  docs/assignment.md into a versioned specification (docs/specs/NNN-feature.md)
  with traceable REQ-* IDs, acceptance criteria, vertical slices, and concrete
  Architecture Decision Records (docs/adr/).
---

# Spec-Plan Skill (Phase 1: Requirements, Spec & ADRs)

Produce a crystal-clear, testable specification and concrete ADRs **before** any production code is written.

## Steps

1. **Gather Inputs**
   - Read `docs/assignment.md`, `AGENTS.md`, `docs/design/reference-board.png` (if UI is involved), and any existing specs in `docs/specs/` or ADRs in `docs/adr/`.
   - Identify every explicit requirement and list all underspecified edge cases (e.g., first-click safety, chording, auth mechanism, score/timer validation, leaderboard tie-breaking, error states).

2. **Targeted Design Interview**
   - Use `ask_question` one question at a time to resolve meaningful product or architectural ambiguities.
   - Always provide a `(Recommended)` default option grounded in maintainability and the 3-hour budget.
   - Never ask questions whose answers already exist in the repository.

3. **Draft the Specification (`status: DRAFT`)**
   - Create `docs/specs/NNN-<feature-slug>.md` using `docs/templates/SPEC_TEMPLATE.md`.
   - Assign every requirement a unique, permanent ID grouped by domain:
     - `REQ-INFRA-*`, `REQ-AUTH-*`, `REQ-GAME-*`, `REQ-RANK-*`, `REQ-UI-*`, `REQ-NFR-*`
   - For every `REQ-*` ID, include:
     - Concrete **Given / When / Then** acceptance criteria
     - Explicit **Verification Method** (`pytest`, `vitest`, `static`, `browser-e2e`)
   - Define exact Data Models, API Contracts (endpoints, payloads, status codes, error shapes), Edge Cases, and Non-Goals.
   - Break work into **dependency-ordered vertical slices** (each independently testable and commit-ready).

4. **Draft Concrete ADRs**
   - For each major architectural decision (e.g., decoupled domain engine, auth & leaderboard trust model, custom CSS design tokens without UI libraries), create `docs/adr/NNNN-<slug>.md` using `docs/templates/ADR_TEMPLATE.md`.
   - Keep each ADR under ~40 lines: Context, Decision, Alternatives Rejected, Consequences, Revisit Trigger.

5. **Human Approval Gate (Mandatory)**
   - Present the draft spec and ADRs to the user for refinement.
   - **Do NOT write production code** until the user explicitly approves.
   - Once approved, update the spec frontmatter to `status: APPROVED` and commit the spec + ADRs using Conventional Commits (`docs(spec): add <feature> specification and ADRs`).
