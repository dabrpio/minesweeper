# ADR-0002: Django Session Auth & Client-Timer Trust Model

- **Status**: Accepted
- **Date**: 2026-12-18
- **Related Spec**: `docs/specs/001-minesweeper-mvp.md`

## Context

The application requires username/password accounts and a per-difficulty Top-5 fastest-player leaderboard. We must choose both an authentication transport between React and Django and a timing/score-submission trust boundary that does not penalize players on slow networks while staying lean within the 3-hour budget.

## Decision

1. **Authentication**: Use Django's native session authentication (`HttpOnly`, `SameSite=Lax` session cookie + CSRF protection) with same-origin `/api/` proxying (Vite in dev, Nginx in Docker).
2. **Timing & Score Submission**: Measure game duration locally in the browser using monotonic `performance.now()` (zero network latency impact on scores) and submit completed wins via `POST /api/scores/` with server-side schema and range validation (`1 <= duration_ms <= 86400000`). **Anti-cheat is explicitly out of scope for MVP.**
3. **Leaderboard Aggregation**: Query PostgreSQL for the top 5 **distinct users** per difficulty by each user's personal best `duration_ms ASC`, tie-broken by earliest `created_at ASC`.

## Alternatives Considered & Rejected

1. **JWT in `localStorage`** — *Rejected because* storing bearer tokens in `localStorage` exposes sessions to XSS and adds refresh-token complexity without mobile/third-party API clients in scope.
2. **Server-measured elapsed time (`start`/`finish`)** — *Rejected because* network round-trip latency unfairly inflates completion times for players on slower connections without actually proving the board was solved honestly.
3. **Full server-authoritative board or deterministic seed+replay verification** — *Rejected for MVP* to keep click UX instant and deliver high-quality core features within the 3-hour cap.

## Consequences

- **Positive**: Strong default web security (HttpOnly cookies, PBKDF2 password hashing, CSRF), zero-lag gameplay, fair local timing regardless of connection speed, and clean Django ORM queries.
- **Trade-offs / Risks**: A malicious authenticated user could craft a direct `POST /api/scores/` request with a fabricated `duration_ms`. Accepted explicitly as an MVP non-goal.

## Revisit Trigger

Revisit when launching public competitive leaderboards or prizes — evolve to **Deterministic Seed + Move Replay Verification** (validating move logs on submit) or a **Server-Authoritative Board** over WebSockets.
