# Plan

**Status:** Docs complete · App not started  

Source of truth for *how* = `docs/*`. This file = *when / what order*.

---

## Short term — MVP (now → first deploy)

Ordered. Finish each phase before starting the next unless blocked.

### 1. Foundation
- [ ] Scaffold monorepo (`client/` + `server/`)
- [ ] Drizzle schema + migrations from `database.md`
- [ ] Docker Compose: Postgres + Redis
- [ ] Auth API (register lock + login JWT)
- [ ] Problems API (CRUD + tags)

### 2. Core algorithm
- [x] `calculateSM2` pure function
- [x] Vitest edge cases (first review, fail streak, EF floor, rating = 3)
- [x] Review API: `GET /reviews/due`, `POST /reviews/:problemId` (single txn)

### 3. Basic UI
- [x] API client (Axios + JWT + error shape)
- [x] Auth UI (register once, then login)
- [x] Problem list / create / edit / delete
- [x] TanStack Query for server data

### 4. Import + Search
- [ ] CSV import (parse → report → commit txn)
- [ ] Search API + Redis cache (works with Redis down)
- [ ] Search UI (debounced filters)

### 5. Review Mode UI (flagship)
- [ ] Due queue flashcards (flip, rate 1–5)
- [ ] Optimistic updates + rollback
- [ ] Empty states (“all caught up” vs no problems)

### 6. Dashboard
- [ ] Analytics API (summary, heatmap, weak topics)
- [ ] Dashboard UI (streak, difficulty, heatmap, weak topics, due today)

### 7. Ship
- [ ] PWA shell (installable; no offline API cache)
- [ ] Multi-stage Docker; Express serves static client
- [ ] Deploy to Railway
- [ ] Real-device smoke test (review ≤ 3 taps)

**Short-term done when:** public URL works, SM-2 tests pass, core review flow ≤ 3 taps, contracts in `docs/` honored.

---

## Long term — after v1 (out of MVP)

Do not start these until short term is shipped.

- LeetCode browser extension / auto-sync solved problems
- Export / share progress reports
- Multi-user accounts (auth + data isolation)
- ML-assisted difficulty / recall hints
- Auth harden: refresh tokens or httpOnly cookies (if threat model changes)
- Cursor pagination if problem count grows large
- Tooling: Antigravity-only `GEMINI.md` overrides if needed
