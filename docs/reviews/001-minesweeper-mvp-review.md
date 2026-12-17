# Independent Verification Report: Minesweeper MVP

- **Spec Audited**: `docs/specs/001-minesweeper-mvp.md` (`status: APPROVED`)
- **ADRs Audited**:
  - `docs/adr/0001-pure-domain-minesweeper-engine.md` (`Accepted`)
  - `docs/adr/0002-session-auth-and-client-timer-trust-model.md` (`Accepted`)
  - `docs/adr/0003-custom-css-design-token-system.md` (`Accepted`)
- **Branch**: `feat/minesweeper-mvp`
- **Date**: 2026-12-18
- **Reviewer**: Independent Fresh-Context Spec Compliance Reviewer (`research` subagent)

## Automated Verification Summary

| Layer | Command / Method | Result | Notes |
| :--- | :--- | :--- | :--- |
| Layer 1: Static & Policy | `bash scripts/verify.sh --static` | **PASS** | 0 forbidden UI libs (`frontend/package.json` + full `frontend/src/` import audit), Ruff 0 errors, Django `manage.py check` 0 issues, `tsc --noEmit` 0 errors, ESLint 0 errors, `vite build` PASS |
| Layer 2: Automated Tests | `bash scripts/verify.sh --test` | **PASS** | Backend `pytest` **8 passed** (`accounts/tests.py`: 5 incl. HttpOnly + CSRF enforcement, `scores/tests.py`: 3); Frontend `vitest` **11 passed** (`engine.test.ts`: 7, `App.test.tsx`: 4 incl. live timer + New Game reset) |
| Layer 3: Live Browser E2E | Antigravity `browser` subagent / live server | **PENDING USER CHROME / VISUAL CHECK** | Live stack verified running (`127.0.0.1:8000` + `127.0.0.1:5173`); WSL Chrome DevTools remote debugging (`DevToolsActivePort`) not enabled on host — pending user visual inspection or Chrome remote-debugging run |
| Layer 4: Independent Audit | Fresh-context `research` subagent | **PASS** | All 18 `REQ-*` IDs verified; all 5 non-blocking hardening observations remediated and re-verified |

## Requirement Traceability Matrix (RTM)

| REQ ID | Implementation Reference | Test Reference | Browser E2E | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| `REQ-INFRA-01` | `docker-compose.yml#L1-L40`, `backend/Dockerfile#L1-L16`, `backend/entrypoint.sh#L1-L5`, `frontend/Dockerfile#L1-L15`, `frontend/nginx.conf#L1-L19`, `.env.example#L1-L8`, `README.md#L18-L35` | `.github/workflows/ci.yml#L1-L98`, `scripts/verify.sh#L1-L190` | Live dev proxy active; `docker compose up --build` ready | `PASS` |
| `REQ-INFRA-02` | `backend/AGENTS.md#L1-L23`, `frontend/AGENTS.md#L1-L20`, `scripts/verify.sh#L45-L190`, `.github/workflows/ci.yml#L10-L98` | `bash scripts/verify.sh --all` | N/A | `PASS` |
| `REQ-AUTH-01` | `backend/accounts/serializers.py#L8-L30`, `backend/accounts/views.py#L22-L41`, `backend/accounts/urls.py#L7`, `backend/config/settings.py#L89-L106` | `backend/accounts/tests.py#L6-L58` (`test_req_auth_01_*` incl. `HttpOnly` cookie check & `IntegrityError` handling) | Pending Chrome E2E | `PASS` |
| `REQ-AUTH-02` | `backend/accounts/serializers.py#L33-L35`, `backend/accounts/views.py#L44-L62`, `backend/accounts/urls.py#L8` | `backend/accounts/tests.py#L61-L86` (`test_req_auth_02_*`) | Pending Chrome E2E | `PASS` |
| `REQ-AUTH-03` | `backend/accounts/views.py#L14-L19`, `backend/accounts/views.py#L65-L83`, `backend/accounts/urls.py#L6`, `backend/accounts/urls.py#L9-L10` | `backend/accounts/tests.py#L89-L141` (`test_req_auth_03_*` incl. `enforce_csrf_checks=True`) | Pending Chrome E2E | `PASS` |
| `REQ-AUTH-04` | `backend/config/settings.py#L109-L115`, `backend/scores/views.py#L11-L12`, `backend/scores/views.py#L36-L37`, `frontend/src/App.tsx#L33`, `frontend/src/App.tsx#L114-L116`, `frontend/src/hooks/useMinesweeperApi.ts#L62-L68` | `backend/scores/tests.py#L9-L21`, `frontend/src/App.test.tsx#L51-L68` | Pending Chrome E2E | `PASS` |
| `REQ-GAME-01` | `frontend/src/domain/minesweeper/engine.ts#L3-L7`, `frontend/src/domain/minesweeper/engine.ts#L30-L60` | `frontend/src/domain/minesweeper/engine.test.ts#L67-L88` | N/A | `PASS` |
| `REQ-GAME-02` | `frontend/src/domain/minesweeper/engine.ts#L62-L130`, `frontend/src/domain/minesweeper/engine.ts#L204-L210` | `frontend/src/domain/minesweeper/engine.test.ts#L90-L125` | N/A | `PASS` |
| `REQ-GAME-03` | `frontend/src/domain/minesweeper/engine.ts#L118-L122`, `frontend/src/domain/minesweeper/engine.ts#L154-L180`, `frontend/src/components/Board.tsx#L160` (chording confirmed absent) | `frontend/src/domain/minesweeper/engine.test.ts#L127-L161` | N/A | `PASS` |
| `REQ-GAME-04` | `frontend/src/domain/minesweeper/engine.ts#L213-L239`, `frontend/src/components/Board.tsx#L63-L66` (2-state flag only) | `frontend/src/domain/minesweeper/engine.test.ts#L163-L182`, `frontend/src/App.test.tsx#L86-L89` | N/A | `PASS` |
| `REQ-GAME-05` | `frontend/src/domain/minesweeper/engine.ts#L111-L113`, `frontend/src/domain/minesweeper/engine.ts#L133-L152`, `frontend/src/domain/minesweeper/engine.ts#L182-L202`, `frontend/src/components/Board.tsx#L139-L173` | `frontend/src/domain/minesweeper/engine.test.ts#L184-L220` | N/A | `PASS` |
| `REQ-GAME-06` | `frontend/src/App.tsx#L25`, `frontend/src/App.tsx#L36-L78`, `frontend/src/components/Board.tsx#L60`, `frontend/src/domain/minesweeper/engine.ts#L241-L255` | `frontend/src/domain/minesweeper/engine.test.ts#L222-L230`, `frontend/src/App.test.tsx#L148-L174` (live timer + New Game reset) | Pending Chrome E2E | `PASS` |
| `REQ-RANK-01` | `backend/scores/models.py#L4-L40`, `backend/scores/migrations/0001_initial.py#L16-L31`, `backend/scores/serializers.py#L6-L8`, `backend/scores/services.py#L9-L22`, `backend/scores/views.py#L11-L33`, `frontend/src/App.tsx#L80-L99` | `backend/scores/tests.py#L24-L58` (`test_req_rank_01_*`) | Pending Chrome E2E | `PASS` |
| `REQ-RANK-02` | `backend/scores/services.py#L25-L57`, `backend/scores/views.py#L36-L61`, `backend/scores/urls.py#L7` | `backend/scores/tests.py#L61-L122` (`test_req_rank_02_*`) | Pending Chrome E2E | `PASS` |
| `REQ-UI-01` | `frontend/package.json#L13-L34`, `frontend/src/index.css#L1-L80`, `frontend/src/*.module.css`, `frontend/src/components/Icons.tsx#L1-L85` | `scripts/verify.sh#L45-L81` + full import inspection | N/A | `PASS` |
| `REQ-UI-02` | `frontend/src/index.css#L5-L31`, `frontend/src/components/Board.tsx#L24-L177`, `frontend/src/components/Board.module.css#L12-L257`, `frontend/src/components/Icons.tsx#L5-L85` | `frontend/src/App.test.tsx#L70-L96` | Pending Chrome E2E | `PASS` |
| `REQ-UI-03` | `frontend/src/App.tsx#L22-L165`, `frontend/src/App.module.css#L19-L102`, `frontend/src/components/AuthForm.tsx`, `frontend/src/components/Leaderboard.tsx`, `frontend/src/hooks/useMinesweeperApi.ts` | `frontend/src/App.test.tsx#L51-L145` | Pending Chrome E2E | `PASS` |
| `REQ-UI-04` | `frontend/src/components/Board.tsx#L179-L201`, `frontend/src/components/AuthForm.tsx#L18-L139`, `frontend/src/components/Leaderboard.tsx#L53-L57`, `frontend/src/App.tsx#L92-L96` | `frontend/src/App.test.tsx#L51-L68`, `frontend/src/App.test.tsx#L98-L145` | Pending Chrome E2E | `PASS` |

## Independent Reviewer Observations & Remediation

All 5 non-blocking hardening observations flagged by the fresh-context Layer 4 Reviewer were immediately remediated and re-verified:

1. **Live timer & New Game reset test (`REQ-GAME-06`)**: Added Vitest test in `frontend/src/App.test.tsx` verifying monotonic `performance.now()` timer ticks (`000` -> `003`) and reset to `000`/hidden board on clicking `New Game`.
2. **Offline network error fallback (`REQ-UI-04`)**: Updated `frontend/src/components/AuthForm.tsx` to display a clear fallback banner when non-`ApiError` network rejections occur.
3. **HttpOnly & CSRF test enforcement (`REQ-AUTH-01`, `REQ-AUTH-03`)**: Added explicit `sessionid` `httponly` assertion and `APIClient(enforce_csrf_checks=True)` test verifying `403` without `X-CSRFToken` and `200` with a valid CSRF token in `backend/accounts/tests.py`.
4. **Concurrent duplicate registration race (`REQ-AUTH-01`)**: Wrapped `User.objects.create_user(...)` in `backend/accounts/views.py` to catch `IntegrityError` and return a clean `400 Bad Request`.
5. **CSS token consistency (`REQ-UI-02`)**: Updated `FlagIcon` in `frontend/src/components/Icons.tsx` to use `var(--color-flag)` instead of hardcoded hex values.

## Sign-Off

- **Overall Verdict (Layers 1, 2, 4)**: **APPROVED** (18/18 `REQ-*` PASS, 0 open defects)
- **Layer 3 Note**: Ready for live browser visual check at `http://localhost:5173` (or `docker compose up --build`).
