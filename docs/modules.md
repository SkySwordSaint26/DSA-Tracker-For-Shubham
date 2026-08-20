# DSA Tracker — System Module Specification

**Engineering Architecture Document**

| | |
|---|---|
| **Companion to** | prd.md |
| **Audience** | Solo developer (self), future reviewers/interviewers |
| **Purpose** | Decompose the PRD into isolated, testable modules with strict boundaries, failure contracts, and a dependency-driven build order |
| **Status** | v2.0 |

---

## 1. Design Principles

These apply uniformly across every module. Violations are bugs, not tradeoffs.

1. **Postgres is the single source of truth.** Redis is a derived, disposable cache. The system must be fully correct with Redis offline — slowness is acceptable, data loss is not.
2. **Module boundaries are enforced by interface, not convention.** Each module exposes a defined contract. No module reaches into another's tables, internal functions, or implementation details.
3. **Business logic is never in controllers or route handlers.** Handlers deserialize, validate, delegate to a service, and serialize the response. Nothing more.
4. **Failures are explicit, not silent.** Every module defines its failure modes. Callers handle them or propagate them — no swallowed errors, no empty catches.
5. **Pure functions over stateful services wherever possible.** SM-2 is the obvious case, but validation, CSV parsing, and cache key generation are also pure.

---

## 2. System Topology

```
┌──────────────────────────────────────────────────────────────┐
│                    CLIENT (React PWA)                         │
│                                                              │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐  ┌────────────┐  │
│  │ Auth UI  │  │ Problem   │  │ Review   │  │ Dashboard  │  │
│  │          │  │ Log UI    │  │ Mode UI  │  │ + Search   │  │
│  └──────────┘  └───────────┘  └──────────┘  └────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────────┐│
│  │ API Client Layer (centralized fetch, auth headers,       ││
│  │ error normalization, optimistic update helpers)           ││
│  └──────────────────────────────────────────────────────────┘│
└──────────────────────────┬───────────────────────────────────┘
                           │ HTTPS / JSON / JWT Bearer
┌──────────────────────────▼───────────────────────────────────┐
│                    SERVER (Node/Express)                      │
│                                                              │
│  ┌──────────────────────────────────────────────────────────┐│
│  │ Middleware Pipeline: cors → rateLimit → parseJSON →      ││
│  │ requestId → authenticate → validateSchema → route        ││
│  └──────────────────────────────────────────────────────────┘│
│                                                              │
│  ┌──────────┐  ┌───────────┐  ┌──────────┐  ┌────────────┐  │
│  │ Auth     │  │ Problem   │  │ Review / │  │ Import     │  │
│  │ Service  │  │ Service   │  │ SM-2     │  │ Service    │  │
│  └──────────┘  └───────────┘  └──────────┘  └────────────┘  │
│  ┌──────────┐  ┌───────────┐                                 │
│  │ Search   │  │ Analytics │                                 │
│  │ Service  │  │ Service   │                                 │
│  └──────────┘  └───────────┘                                 │
│                                                              │
│  ┌──────────────────────────────────────────────────────────┐│
│  │ Data Access Layer (Drizzle ORM — sole owner of           ││
│  │ SQL generation, connection pooling, transaction mgmt)    ││
│  └──────────────────────────────────────────────────────────┘│
└──────────┬──────────────────────────┬────────────────────────┘
           │                          │
    ┌──────▼──────┐            ┌──────▼──────┐
    │ PostgreSQL  │            │    Redis     │
    │ (durable)   │            │ (ephemeral)  │
    └─────────────┘            └─────────────┘
```

---

## 3. Data Layer `[P0]`

**Responsibility:** Schema definition, migrations, connection pooling, transaction management. Every other backend module reads/writes through this layer — never around it.

**Depends on:** Nothing. This is the foundation.

**Exposes:**
- Drizzle schema (`server/src/db/schema.ts`) + generated migrations (`server/drizzle/`)
- Shared `db` client (`server/src/db/index.ts`)
- A `db.transaction(async (tx) => …)` helper for multi-table atomic operations

**Does NOT do:**
- Business logic, aggregation, or derived computation — that belongs in services
- Direct exposure to route handlers — services mediate

**Schema:**

| Table | Columns (key fields) | Primary writer |
|---|---|---|
| `users` | `id`, `email`, `password_hash`, `created_at` | Auth Service |
| `problems` | `id`, `user_id`, `title`, `slug`, `url`, `difficulty`, `notes`, `time_taken`, `date_solved`, `ef`, `repetition_count`, `interval`, `next_review_date` | Problem Service (static fields), Review Service (SM-2 fields) |
| `tags` | `id`, `name` | Problem Service |
| `problem_tags` | `problem_id`, `tag_id` | Problem Service |
| `reviews` | `id`, `problem_id`, `recall_rating`, `ef_before`, `ef_after`, `interval_before`, `interval_after`, `reviewed_at` | Review Service |

**Design decisions:**
- SM-2 state (`ef`, `repetition_count`, `interval`, `next_review_date`) lives on `problems` for fast due-query reads. Full history lives in `reviews` for analytics and auditability. This is intentional denormalization — the `reviews` table is the audit log, the `problems` row is the materialized current state.
- Migrations via `drizzle-kit`, incremental and forward-only. No down-migrations in v1 — rollback means redeploy previous code + restore backup.
- `ON DELETE CASCADE` from `problems` → `reviews` and `problem_tags`. Document this explicitly so there's no surprise data loss.
- Full column types, indexes, and Drizzle table definitions live in `database.md` — that file is the schema contract.

**Failure modes:**
- Connection pool exhaustion → return 503, do not queue unboundedly
- Migration failure → fail fast at startup, do not serve traffic on an inconsistent schema

---

## 4. Auth Service `[P1]`

**Responsibility:** Identity issuance and verification for the single user.

**Depends on:** Data Layer

**Exposes:**
- `POST /auth/register` → `{ token, expiresAt }` (one-time bootstrap; reject if a user already exists)
- `POST /auth/login` → `{ token, expiresAt }`
- Middleware: `authenticate(req, res, next)` — verifies JWT, attaches `req.userId`, rejects with 401

**Does NOT do:**
- OAuth, social login, role management, refresh token rotation — all unjustified complexity for a single-user tool
- Rate limiting (that's middleware-pipeline responsibility, not auth-specific)

**Contract details:**
- Password: bcrypt, cost factor 10+
- JWT: HS256, 7-day expiry, payload = `{ userId, iat, exp }`
- On invalid/expired token: `401 { error: { code: "UNAUTHORIZED", message: "..." } }`

**Failure modes:**
- Invalid credentials → 401 (constant-time comparison to prevent timing attacks)
- Duplicate registration attempt → 409 Conflict

---

## 5. Problem Service `[P1]`

**Responsibility:** CRUD for problem entries and tag associations. Owns the static facts about what the user has solved.

**Depends on:** Auth Service (route-level auth), Data Layer

**Exposes:**
- `POST /problems` → `201 { problem }`
- `GET /problems/:id` → `200 { problem }` | `404`
- `PUT /problems/:id` → `200 { problem }`
- `DELETE /problems/:id` → `204` (cascades reviews, invalidates search cache)
- `GET /problems?page=&limit=` → `200 { data, pagination }`

**Does NOT do:**
- Review scheduling, SM-2 state transitions — Review Service owns those fields
- Caching — Search Service owns the cache layer in front of read queries
- CSV parsing — Import Service handles that and calls back into Problem Service

**Cache invalidation contract:**
- On any write (create/update/delete), emit a `problem:changed` event (or call `SearchService.invalidate()` directly). Search Service listens and flushes affected cache entries.

**Failure modes:**
- Duplicate slug on create → 409 Conflict
- Referenced problem not found → 404
- Validation failure (missing title, invalid difficulty enum) → 400 with field-level errors

---

## 6. Review / SM-2 Service `[P1]` — Core Differentiator

**Responsibility:** Own the spaced repetition algorithm and all review-state transitions. This module is what makes the project more than CRUD.

**Depends on:** Problem Service (reads problem existence), Data Layer

**Exposes:**
- `GET /reviews/due` → `[{ problem, daysPastDue }]` ordered by overdue-ness (most overdue first)
- `POST /reviews/:problemId` → body `{ recallRating: 1–5 }`, returns `{ ef, interval, nextReviewDate, repetitionCount }`
- **Pure function (exported, unit-testable, zero I/O):**

```typescript
type SM2State = { ef: number; repetitionCount: number; interval: number };
function calculateSM2(state: SM2State, rating: number): SM2State;
```

**Algorithm reference (SM-2):**

| Condition | Behavior |
|---|---|
| `rating < 3` | Reset `repetitionCount = 0`, `interval = 1`. EF still recalculated (not zeroed). |
| `rating >= 3`, rep 0 | `interval = 1` |
| `rating >= 3`, rep 1 | `interval = 6` |
| `rating >= 3`, rep 2+ | `interval = round(prevInterval × EF)` |
| EF update | `EF' = EF + (0.1 - (5 - rating) × (0.08 + (5 - rating) × 0.02))` |
| EF floor | `max(EF', 1.3)` |

**Does NOT do:**
- Flashcard UI composition (that's frontend)
- Direct writes to Problem Service's static fields (title, tags, notes)
- Analytics aggregation over review history (Analytics Service's job)

**Atomicity requirement:**
- `POST /reviews/:problemId` must write the `reviews` row AND update the SM-2 fields on `problems` in a single transaction. Partial writes (review logged but problems row stale) are a data integrity bug.

**Test requirements (non-negotiable before wiring to API):**
- First-ever review (default EF = 2.5, rep = 0)
- Failed recall after a long streak (rep resets, EF decreases but doesn't collapse)
- EF floor at 1.3 after repeated failures
- Consecutive perfect recalls (EF increases, interval grows multiplicatively)
- Edge: `rating = 3` exactly (boundary between pass/fail behavior)

**Failure modes:**
- Problem not found → 404
- Invalid rating (not 1–5) → 400
- Transaction failure → 500, no partial state persisted

---

## 7. Import Service `[P2]`

**Responsibility:** Ingest LeetCode CSV exports into `problems`, safely and idempotently.

**Depends on:** Problem Service (delegates creation, never bypasses it)

**Exposes:**
- `POST /import/csv` (multipart) → `{ imported: number, skipped: number, errors: [{ row, reason }] }`

**Does NOT do:**
- Live scraping or polling of LeetCode
- Merge-on-conflict (duplicates are skipped, not updated — merging is a future-scope decision)
- Bypass Problem Service validation (imported rows go through the same validation as manual creates)

**Two-phase design:**
1. **Parse + validate:** Read the CSV, map columns to schema, detect duplicates by title/slug, collect errors. Pure function, no DB writes.
2. **Commit:** Batch-insert valid rows via Problem Service. Wrap in transaction — if the batch fails partway, roll back entirely and report.

**Failure modes:**
- Malformed CSV (bad encoding, missing headers) → 400 with parse error details
- Partial batch failure → full rollback, return error report, zero rows committed
- File too large → reject at middleware level (configurable max size)

---

## 8. Search Service `[P1]`

**Responsibility:** Fast, cached lookups over problems. The performance showcase module.

**Depends on:** Problem Service (source data), Redis (cache), Data Layer (cache-miss fallback)

**Exposes:**
- `GET /search?q=&tag=&difficulty=` → `{ results, cached: boolean, responseTimeMs }`
- Internal: `invalidate(problemId?)` — flush affected cache entries; called by Problem Service on writes

**Does NOT do:**
- Own or mutate problem data
- Full-text search (title substring + tag/difficulty filtering is sufficient for the problem set size)

**Cache strategy:**
- Key: `search:{userId}:{sha256(normalizedQueryParams)}`
- TTL: 1 hour (safety net; primary invalidation is write-driven)
- On cache miss: query Postgres, populate cache, return result
- On any Problem Service write: flush all cache entries for that user (simple and correct; per-entry invalidation is premature optimization for a single-user app)
- Log hit/miss + response time on every request — this data is the before/after performance evidence

**Performance target:** p95 < 5ms on cache hit (per PRD FR-14)

**Failure modes:**
- Redis unavailable → fall through to Postgres transparently (degraded performance, not an outage)
- Cache poisoning (stale data served after write) → mitigated by write-driven invalidation + TTL backstop

---

## 9. Analytics Service `[P2]`

**Responsibility:** Aggregate read queries for dashboard metrics. All computation, no mutation.

**Depends on:** Data Layer (reads `problems`, `reviews`, `problem_tags`)

**Exposes:**
- `GET /analytics/summary` → `{ streak, solvesByDifficulty: { easy, medium, hard }, dueToday }`
- `GET /analytics/heatmap?range=6m` → `[{ date, count }]` (date-bucketed solve/review activity)
- `GET /analytics/weak-topics` → `[{ tag, avgRating, reviewCount }]` where `avgRating < WEAK_THRESHOLD` and `reviewCount >= MIN_SAMPLE_SIZE`

**Does NOT do:**
- Real-time push updates (no WebSockets — poll on page load, that's it)
- Write to any table
- Cache its own results (if performance becomes an issue, Search Service's pattern can be replicated — but measure first)

**Configurable constants:**
- `WEAK_THRESHOLD` (default: 3.0) — average recall rating below which a topic is flagged
- `MIN_SAMPLE_SIZE` (default: 3) — minimum reviews before a topic qualifies for weak-topic analysis

**Streak logic:**
- A "day" is UTC-midnight to UTC-midnight. Streak counts consecutive days with ≥1 review or solve. Timezone conversion happens only at display time on the frontend.

**Failure modes:**
- No data yet → return zeroed/empty metrics, not errors (empty state is valid state)

---

## 10. Frontend Modules

### 10.1 API Client Layer `[P1]`

Centralized HTTP client. Every frontend module talks to the backend through this — never raw `fetch` calls scattered across components.

- Attaches JWT from auth state to every request
- Normalizes error responses into a consistent shape
- Provides optimistic update helpers (update local state → fire request → rollback on failure)
- Handles 401 globally (redirect to login, clear stale token)

### 10.2 Auth UI `[P1]`

- Login form, registration form (first-use only)
- Token stored in memory (preferred) or `localStorage` (document the XSS tradeoff if chosen)
- Route guard HOC/wrapper: unauthenticated → redirect to `/login`

### 10.3 Problem Log UI `[P1]`

- Paginated list view with sort/filter controls
- Create/edit form: title, URL, difficulty (enum select), tags (multi-select/autocomplete), notes (markdown textarea), date solved, time taken
- CSV import UI: file picker → dry-run report (imported/skipped/errors) → confirm to commit

### 10.4 Review Mode UI `[P1]` — The Flagship UX

- Fetch due-today queue on mount
- Flashcard interaction: front (title + tags + difficulty) → tap to reveal back (notes/approach) → rate recall 1–5 → optimistic update → next card
- Progress indicator (e.g., "3 of 12 reviewed")
- Empty state: "You're all caught up" with next-due date shown
- Touch targets ≥ 48px, one-handed reachability — the PRD's "≤ 3 taps" requirement lives or dies here

### 10.5 Dashboard UI `[P2]`

- Streak counter (prominent, motivational)
- Solve count by difficulty (bar/donut chart)
- Activity heatmap (GitHub-contribution-graph style, calendar view)
- Weak-topics callout (list of flagged tags with avg rating)
- Due-today count badge

### 10.6 Search UI `[P2]`

- Filter bar: text input (debounced, 300ms), tag multi-select, difficulty dropdown
- Instant results below filters
- Display `cached` and `responseTimeMs` in dev mode for performance visibility

### 10.7 PWA Shell `[P3]`

- `manifest.json` with app name, icons, theme color, `display: standalone`
- Service worker: cache app shell (HTML/CSS/JS) for offline launch; API responses are NOT cached offline (stale review state is worse than "you're offline")
- Install prompt handling

---

## 11. Cross-Cutting Standards

| Concern | Standard |
|---|---|
| **Error shape** | All API errors: `{ error: { code: string, message: string, details?: any } }`. Frontend has one error handler, not per-component try/catch. |
| **Request validation** | Validate at the API boundary with a schema validator (Zod/Joi). Invalid requests never reach service code. |
| **Logging** | Structured JSON logs: `{ requestId, method, path, status, durationMs, userId }`. Minimum: every request/response cycle. |
| **Config** | All secrets and connection strings via environment variables. `.env.example` committed, `.env` gitignored. |
| **Timestamps** | All stored as UTC. Frontend converts to local for display. Streak and heatmap logic operates on UTC — mixing timezones here is a silent correctness bug. |
| **HTTP status codes** | `200` success, `201` created, `204` deleted, `400` validation, `401` auth, `404` not found, `409` conflict, `500` server error. No `200` with error body. |

---

## 12. Dependency Graph & Build Order

```
                    Data Layer [P0]
                         │
              ┌──────────┼──────────┐
              ▼          ▼          ▼
         Auth Service  (Redis)     │
              │                    │
              ▼                    │
        Problem Service ───────────┤
              │                    │
       ┌──────┼──────┬─────────┐   │
       ▼      ▼      ▼         ▼   │
    Review  Import  Search  Analytics
    / SM-2  Service Service  Service
```

**Build sequence (2-week timeline):**

| Phase | Days | Modules | Rationale |
|---|---|---|---|
| 1 | 1–2 | Data Layer → Auth Service → Problem Service (backend only) | High fan-out foundation. Testable via curl/Postman before any UI exists. |
| 2 | 3–4 | SM-2 pure function (unit tests first) → Review Service API | Highest-risk, highest-value module. Surface bugs here early, not on day 12. |
| 3 | 5–6 | Auth UI → Problem Log UI → API Client Layer | Frontend catches up to working backend. End-to-end flow now works. |
| 4 | 7–8 | Import Service + UI, Search Service + Redis | P2 modules with clear specs. Search benchmarking happens here. |
| 5 | 9–10 | Review Mode UI | Flagship UX. Deserves focused, unhurried time — not exhausted end-of-sprint work. |
| 6 | 11–12 | Analytics Service + Dashboard UI | Read-only aggregation, lowest coupling. |
| 7 | 13–14 | PWA shell, Docker Compose, deploy, polish | Containerization, production readiness, real-device testing. |

**Why this order:** Modules with the highest downstream dependency count are built first. SM-2 is front-loaded because it's high-risk and high-value — the thing you'll be asked to whiteboard. Review Mode UI is deliberately mid-sprint, not end-of-sprint, because it's the product's reason to exist.

---

## 13. Definition of Done (per module)

A module is "done" when:

- [ ] Its exposed contract matches this document
- [ ] No backward edges in the dependency graph (no circular dependencies)
- [ ] Errors handled at its boundary, not left to bubble
- [ ] `[P0]`/`[P1]` modules have test coverage; SM-2 has exhaustive edge-case tests
- [ ] Works with Redis offline (cache-miss path is correct)
- [ ] Works with empty data (first-use state renders correctly, not crashes)

---

## 14. Intentional Non-Decisions

What was deliberately excluded, and why — because articulating what you chose *not* to build is as important as what you built.

| Excluded | Rationale |
|---|---|
| WebSockets / real-time sync | Single user, single session. No concurrent-state problem exists. |
| Microservices | Solo project, single deploy target. A modular monolith at the correct scale. Splitting services adds network overhead, operational complexity, and deployment coordination with zero benefit. |
| GraphQL | REST is sufficient for this data shape. GraphQL's value is in flexible client-driven queries across complex object graphs — this app has 4 entities with simple relationships. |
| Multi-tenancy | Single-user by design (PRD §1.4). Documented as future work if ever extended. |
| Refresh token rotation | 7-day JWT expiry on a personal tool is an acceptable tradeoff. Full rotation adds implementation surface with no security payoff for this threat model. |
| Down-migrations | v1 moves forward only. Schema rollback = redeploy + restore backup. Down-migrations add maintenance burden and false confidence. |
