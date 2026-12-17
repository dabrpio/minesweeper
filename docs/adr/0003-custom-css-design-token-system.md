# ADR-0003: Custom CSS Design-Token System Without UI Libraries

- **Status**: Accepted
- **Date**: 2026-12-18
- **Related Spec**: `docs/specs/001-minesweeper-mvp.md`

## Context

The assignment explicitly forbids React UI component libraries (`React, bez bibliotek komponentów UI`), and the user provided `docs/design/reference-board.png` (Google Minesweeper visual style) as the target aesthetic. As the foundation of a long-lived product, styling must stay maintainable, consistent, and themeable without ad-hoc inline styles.

## Decision

Build a lightweight, zero-dependency design system using:
- Global CSS custom properties and base reset in `frontend/src/index.css` (palette, spacing, typography, radii, shadows, number colors, tile sizes).
- Scoped **CSS Modules** (`*.module.css`) co-located with each React component (`Board`, `Cell`, `HeaderBar`, `Leaderboard`, `AuthForm`).
- Custom inline SVG icons (flag, stopwatch, mine, reset) — zero icon-pack or UI-kit dependencies.
- Automated enforcement via `.agents/hooks/pre_tool_guard.py` and `scripts/verify.sh --static`.

## Alternatives Considered & Rejected

1. **Third-party UI component kits (`MUI`, `AntD`, `Chakra`, `Radix`, `shadcn`)** — *Rejected (hard constraint)* and deterministically blocked by workspace hooks and CI.
2. **Inline styles / single monolithic CSS file** — *Rejected because* it scales poorly for a long-lived product and risks selector collisions across views.

## Consequences

- **Positive**: Tiny bundle size, pixel-accurate reproduction of `docs/design/reference-board.png` (including dynamic revealed-vs-hidden grass contour borders), full control over keyboard/mouse interactions, and easy future theming (e.g., dark mode or classic retro skin by swapping CSS variables).
- **Trade-offs / Risks**: Focus states, form error accessibility, and responsive layout must be crafted intentionally in our own CSS rather than inherited from a library.

## Revisit Trigger

Revisit if the product expands to dozens of complex enterprise forms/modals where an internal shared primitives package (`frontend/src/ui/`) should be extracted and documented with Storybook.
