# DSA Tracker — Architecture

## Decisions

| # | Decision | Why |
|---|---|---|
| 1 | **Modular monolith** (one Express process) | Solo app; no team/scale need for microservices. Module dirs + `index.ts` barrels enforce boundaries. |
| 2 | **PostgreSQL** | Relational data (problems↔reviews↔tags), due-date filters, analytics aggregations, transactional review submit. |
| 3 | **Drizzle** (+ raw `sql` for analytics) | Schema in TS, typed query builder, drizzle-kit migrations. Raw SQL for awkward aggregations. |
| 4 | **Redis optional** | Cache search only. App fully correct without it. Flush-all on problem writes; 1h TTL backstop. |
| 5 | **REST + Zod + envelope** | `{ data }` / `{ error: { code, message, details? } }`. Offset pagination. Same middleware order everywhere. |
| 6 | **JWT in localStorage, 7d, no refresh** | Stateless; single-user registration lock (409 after first). Sessions/refresh are overkill for this threat model. |
| 7 | **SM-2 = pure function** | `calculateSM2(state, rating) → state`. Zero imports. Service does I/O around it. |
| 8 | **Auth Context + TanStack Query** | Auth is global/rare; server data needs cache, invalidation, optimistic updates. |
| 9 | **Group by feature** | `client/src/features/*`, `server/src/modules/*`. Import only via module `index.ts`. |
| 10 | **AppError → global handler** | Services throw; middleware formats. Never `res.status().json()` in services. |
| 11 | **Static client from Express** | One deploy/URL, no CORS. Multi-stage Docker; compose for Postgres+Redis locally. |

## Request pipeline

```
CORS → Rate limit → JSON → Request ID → JWT → Zod → Controller → Service → Data
```

## Review submit (happy path)

```
Tap rating → optimistic UI → POST /reviews/:id
  → auth + Zod → service: load state → calculateSM2() → txn (insert review + update problem)
  → invalidate search cache → 200
  → on failure: rollback queue + toast
```

## Structure (abbrev.)

```
client/src/{api,components,features,hooks,lib}
server/src/{db/, modules/*/index.ts, middleware, lib, app.ts}
server/drizzle/   # generated SQL migrations
```

## Invariants (never break)

1. Correct with Redis offline (search just slower).
2. `calculateSM2()` has zero imports.
3. No cross-module table writes — use owning service API.
4. Controllers have zero business logic.
5. All API errors go through the global handler.
6. All timestamps UTC (frontend displays local).
7. Every optimistic update has a rollback path.
