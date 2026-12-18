# Frontend Scoped Rules (React + TypeScript + Custom CSS)

These rules apply to all work inside `frontend/`.

## Hard Constraints

- **ZERO UI component libraries** (`@mui/*`, `antd`, `@chakra-ui/*`, `@mantine/*`, `@radix-ui/*`, `shadcn`, etc. are strictly forbidden).
- Use global CSS custom properties in `frontend/src/index.css` + co-located **CSS Modules** (`*.module.css`) + custom inline SVGs.
- Follow `docs/design/reference-board.png` and `docs/adr/0003-custom-css-design-token-system.md`.

## Architecture & Boundaries

- **Pure Domain Core**: All Minesweeper rules live in framework-free, immutable TypeScript modules under `src/domain/minesweeper/` with injectable RNG (`ADR-0001`). Never put board generation or flood-fill logic inside React components.
- **Server State**: Use `@tanstack/react-query` (`src/api/` + `src/hooks/`) with explicit query keys (`['auth', 'me']`, `['leaderboard']`) and `queryClient.invalidateQueries({ queryKey: ['leaderboard'] })` on winning score submission.
- **CSRF & Cookies**: Always send `credentials: 'include'` on `fetch` requests and attach `X-CSRFToken` from the `csrftoken` cookie on mutating (`POST`) calls.

## Testing & Quality

- Reference `REQ-*` IDs in Vitest test descriptions (`it('REQ-GAME-02: first click is never a mine', ...)`).
- Keep `npx tsc --noEmit`, `npm run lint`, and `npm test -- --run` passing cleanly.
