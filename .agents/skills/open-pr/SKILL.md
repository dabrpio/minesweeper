---
name: open-pr
description: >-
  Use this skill in Phase 4 to open a GitHub Pull Request via gh CLI that
  strictly follows .github/pull_request_template.md, linked to the approved
  spec, ADRs, and signed verification report.
---

# Open-PR Skill (Phase 4: Structured PR Submission)

Open a clean, recruiter-grade Pull Request with full traceability from spec to verification.

## Preconditions

1. Verify `bash scripts/verify.sh --all` passes with exit code `0`.
2. Verify a signed review report exists in `docs/reviews/<feature>-review.md` with zero `FAIL` or `PARTIAL` requirements.
3. Ensure all changes are committed on a feature branch (not `main`) using Conventional Commits.

## Steps

1. **Generate PR Body from Template**
   - Read `.github/pull_request_template.md`.
   - Fill every section accurately using the approved spec (`docs/specs/`), ADRs (`docs/adr/`), review report (`docs/reviews/`), and `git diff main...HEAD --stat`.
   - Explicitly flag high-risk areas for human review (authentication, database migrations, score/timer validation, security headers).
   - Write the completed PR body to `docs/reviews/<feature>-pr.md`.

2. **Push & Open PR via `gh`**
   - Push the current branch: `git push -u origin HEAD`.
   - Open the PR:
     ```bash
     gh pr create --title "<conventional title>" --body-file docs/reviews/<feature>-pr.md
     ```
   - If `gh` is not authenticated or no remote is configured yet, keep `docs/reviews/<feature>-pr.md` saved and inform the user of the exact `gh auth login` / `git remote add` command needed.

3. **Report Back**
   - Return the PR URL (or saved PR body path) and highlight the specific high-risk sections for the user's final review and merge.
