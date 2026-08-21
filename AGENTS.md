# AGENTS.md — DSA Tracker

Standing instructions for any coding agent (Codex, Antigravity, Cursor, Claude Code, etc.).  
Product and design detail lives in `docs/` — read those; do not invent alternatives.

---

## What this is

Single-user, mobile-first web app: log LeetCode solves, review with **SM-2** spaced repetition, search (Redis-cached), dashboard analytics. Modular monolith. Solo developer.

---

## Doc map (read before coding)

| Need | File |
|---|---|
| Product scope / stories | `docs/prd.md` |
| Architecture decisions + invariants | `docs/architecture.md` |
| Module boundaries, SM-2 rules, build order | `docs/modules.md` |
| Schema, indexes, Drizzle | `docs/database.md` |
| HTTP endpoints + envelopes | `docs/api.md` |
| Libraries | `docs/techstack.md` |
| Screens / journeys | `docs/user_flow.md` |
| UI / UX / motion | `docs/ui.md` |
| Branching | `docs/git-flow.md` |
| Short / long-term task order | `docs/plan.md` |

Skills (on-demand workflows): `.agents/skills/*/SKILL.md`

---

## Stack (do not substitute)

**Backend:** Node (LTS), Express, TypeScript, PostgreSQL, **Drizzle** (`drizzle-orm` + `drizzle-kit` + `pg`), Redis (search cache only), JWT + bcrypt, Zod, Vitest  

**Frontend:** React (Vite), TypeScript, Tailwind, Axios, Recharts, React Context (auth), TanStack Query (server data), Vite PWA, shadcn/ui + framer-motion (see `docs/ui.md`)  

**Deploy:** Docker multi-stage; Express serves static client; Compose for Postgres + Redis locally; Railway

---

## Invariants (never break)

1. App is fully correct with Redis offline (search just slower).
2. `calculateSM2()` has **zero imports** — pure `(state, rating) → state`.
3. No cross-module table writes — use owning service public API.
4. Controllers have zero business logic.
5. All API errors go through the global error handler (`AppError` → middleware).
6. All timestamps stored UTC; frontend displays local.
7. Every optimistic UI update has a rollback path.

---

## Layout

```
client/src/{api,components,features,hooks,lib}
server/src/{db/, modules/*/index.ts, middleware, lib, app.ts}
server/drizzle/   # generated SQL migrations
docs/
```

Import modules only via each module’s `index.ts` barrel.

---

## API / data conventions

- Envelope: success `{ data }`, error `{ error: { code, message, details? } }`
- Auth: `Authorization: Bearer <jwt>` (except register/login/health)
- Validate bodies with Zod at the boundary
- Review submit: one DB transaction (insert `reviews` + update SM-2 on `problems`)
- Schema contract: `docs/database.md` — do not invent columns or endpoints

---

## Git

- Day-to-day: branch `feat/*` | `fix/*` | `chore/*` off **`dev`**
- Merge into `dev`; promote `dev` → `main` only when deployable
- Details: `docs/git-flow.md`
- Do not commit secrets (`.env`); do not commit unless the user asks

---

## Do not

- Use **Prisma** (stack is Drizzle)
- Invent schema, routes, or UI patterns that contradict `docs/`
- Make Redis required for correctness
- Put business logic in controllers or SM-2 I/O inside `calculateSM2`
- Build generic purple “AI slop” UI — follow `docs/ui.md`
- Add microservices, GraphQL, Next.js, Redux/Zustand without an explicit user request

---

## Skills

For multi-step work, open the matching skill under `.agents/skills/`:

- `implement-from-docs` — scaffolding / features from specs
- `review-sm2` — SM-2 algorithm, due queue, review submit
- `ship-ui` — screens, motion, UX from `ui.md` / `user_flow.md`
