# ADR-0001: Pure Domain Minesweeper Engine Decoupled from React

- **Status**: Accepted
- **Date**: 2026-12-18
- **Related Spec**: `docs/specs/001-minesweeper-mvp.md`

## Context

Minesweeper rules (mine placement with first-click safety, neighbor counts, recursive flood-fill, flag toggling, win/loss transitions) are stateful and easy to subtly break if tangled inside React `useState` hooks or DOM event handlers. The product is also intended as a long-lived codebase that may later add replays, statistics, or server-side validation.

## Decision

Implement the entire Minesweeper rule engine as **pure, immutable TypeScript functions** under `frontend/src/domain/minesweeper/` with zero React or browser dependencies and an injectable RNG (`rng?: () => number`). React components act strictly as a thin presentation/state shell calling pure transitions (`createGame`, `revealCell`, `toggleFlag`).

## Alternatives Considered & Rejected

1. **Game logic inside React components / custom hooks** — *Rejected because* testing edge cases (flood-fill boundaries, first-click safety, win/loss lockouts) requires DOM rendering and couples domain rules to UI lifecycle.
2. **Server-side Python game engine for every move** — *Rejected because* round-trip network latency degrades click responsiveness and increases MVP scope beyond the 3-hour budget.

## Consequences

- **Positive**: 100% deterministic, millisecond-fast unit tests (`vitest`) covering every `REQ-GAME-*` rule; clean architectural boundary ready for future replays or shared logic.
- **Trade-offs / Risks**: Requires slight boilerplate to pass immutable board snapshots into React state (negligible at max 15×15 = 225 cells).

## Revisit Trigger

Revisit if competitive multiplayer or strict server-authoritative anti-cheat requires moving board state execution to the backend.
