---
name: implement-from-docs
description: >-
  Implements DSA Tracker features from the project docs with correct module
  boundaries and stack. Use when scaffolding the app, adding backend modules,
  wiring APIs, setting up Drizzle schema, or building features from specs.
---

# Implement from docs

## Before writing code

Read in this order (skip only if already loaded this session):

1. `docs/architecture.md` — decisions + invariants
2. `docs/modules.md` — ownership, failure modes, build order
3. `docs/database.md` — Drizzle schema, indexes, txns
4. `docs/api.md` — routes, envelopes, status codes
5. `docs/techstack.md` — libraries (do not substitute)

For product intent: `docs/prd.md`. For git branches: `docs/git-flow.md`.

## Rules while implementing

- Match `docs/api.md` and `docs/database.md` exactly — no invented fields or endpoints.
- ORM is **Drizzle** (`server/src/db/schema.ts`, `server/drizzle/`). Never Prisma.
- Backend modules under `server/src/modules/<name>/` with public `index.ts` only.
- Controllers: parse → call service → return. No business logic.
- Services throw `AppError` subclasses; global middleware formats errors.
- On problem writes: invalidate search cache (`search:{userId}:*`).
- Redis down must not break the app.

## Suggested build order

Follow `docs/modules.md` phases: Data → Auth → Problems → SM-2/Review → UI → Import/Search → Analytics → PWA/Docker.

## Done when

- Contract matches the docs
- Invariants in `AGENTS.md` / `docs/architecture.md` still hold
- Empty-data and Redis-offline paths work where applicable
