# Independent Verification Report: <Feature Title>

- **Spec Audited**: `docs/specs/<feature>.md`
- **Branch / Commit**: `<branch>` (`<short-sha>`)
- **Date**: YYYY-MM-DD
- **Reviewer**: Independent Fresh-Context Spec Compliance Reviewer

## Automated Verification Summary

| Layer | Command / Method | Result | Notes |
| :--- | :--- | :--- | :--- |
| Layer 1: Static & Policy | `bash scripts/verify.sh --static` | PASS / FAIL | Forbidden UI lib audit, Ruff, Django check, ESLint, `tsc` |
| Layer 2: Automated Tests | `bash scripts/verify.sh --test` | PASS / FAIL | Backend `pytest` + Frontend `vitest` counts |
| Layer 3: Live Browser E2E | Antigravity `browser` subagent | PASS / FAIL | Flows verified + visual match to `docs/design/reference-board.png` |
| Layer 4: Independent Audit | Fresh-context `research` subagent | PASS / FAIL | Requirement Traceability Matrix below |

## Requirement Traceability Matrix (RTM)

| REQ ID | Implementation Reference | Test Reference | Browser E2E | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-XXX-01` | `path/to/file#L10-L40` | `path/to/test#L15` | Verified / N/A | `PASS` / `PARTIAL` / `FAIL` |

## Findings & Gaps

- None (or list every `PARTIAL` / `FAIL` item with concrete remediation steps).

## Sign-Off

- **Overall Verdict**: `APPROVED` / `CHANGES REQUIRED`
