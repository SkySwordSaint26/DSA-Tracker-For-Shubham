# DSA Tracker — API

Base: `/api` · JSON · Auth: `Authorization: Bearer <jwt>` (except register/login/health)

---

## Conventions

**Success**
```ts
{ data: T }                    // 200, 201
// empty body                  // 204
```

**Error**
```ts
{ error: { code: string, message: string, details?: unknown } }
```

**Pagination** (list endpoints)
```ts
{ data: T[], pagination: { page, limit, total, totalPages } }
```

| Status | When |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | Deleted |
| 400 | Validation |
| 401 | Missing/bad JWT or bad credentials |
| 404 | Not found |
| 409 | Conflict (duplicate slug / user exists) |
| 500 | Unexpected |
| 503 | DB unavailable |

All timestamps UTC ISO-8601. Validate every body with Zod before the service.

---

## Auth — public

### `POST /api/auth/register`
One-time. After first user → `409`.

```ts
// body
{ email: string, password: string }  // password min 8
// 201
{ data: { token: string, expiresAt: string } }
```

### `POST /api/auth/login`
```ts
// body
{ email: string, password: string }
// 200
{ data: { token: string, expiresAt: string } }
// 401 bad credentials
```

---

## Health — public

### `GET /api/health`
```ts
{ data: { ok: true } }
```

---

## Problems — auth required

### Problem shape
```ts
{
  id: string
  title: string
  slug: string
  url: string | null
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  notes: string | null
  timeTaken: number | null      // minutes
  dateSolved: string            // YYYY-MM-DD
  tags: string[]                // tag names
  ef: number
  repetitionCount: number
  interval: number
  nextReviewDate: string        // ISO
  createdAt: string
  updatedAt: string
}
```

### `POST /api/problems` → 201
```ts
{
  title: string
  url?: string
  difficulty: 'EASY' | 'MEDIUM' | 'HARD'
  notes?: string
  timeTaken?: number
  dateSolved: string            // YYYY-MM-DD
  tags?: string[]               // find-or-create
}
```
Slug from title. SM-2 defaults: `ef=2.5`, `rep=0`, `interval=0`, `nextReviewDate` = due now.  
Duplicate `(userId, slug)` → `409`. Invalidates search cache.

### `GET /api/problems?page=1&limit=20` → 200 paginated

### `GET /api/problems/:id` → 200 | 404

### `PUT /api/problems/:id` → 200
Same body fields as create (all optional except keep validation). Does **not** touch SM-2 fields. Invalidates search cache.

### `DELETE /api/problems/:id` → 204
Cascades reviews + tags. Invalidates search cache.

---

## Reviews — auth required

### `GET /api/reviews/due` → 200
```ts
{
  data: Array<{
    problem: Problem
    daysPastDue: number
  }>
}
```
`nextReviewDate <= now()`, most overdue first. Empty array if none due.

### `POST /api/reviews/:problemId` → 200
```ts
// body
{ recallRating: 1 | 2 | 3 | 4 | 5 }
// data
{ ef: number, interval: number, nextReviewDate: string, repetitionCount: number }
```
Atomic: insert `reviews` + update problem SM-2 in one txn. Invalid rating → `400`. Missing problem → `404`.

---

## Import — auth required

### `POST /api/import/csv` → 200
`multipart/form-data` field: `file` (CSV).

```ts
{
  data: {
    imported: number
    skipped: number
    errors: Array<{ row: number, reason: string }>
  }
}
```
Duplicates (by slug) skipped, not updated. Batch in a transaction — failure rolls back all inserts.

---

## Search — auth required

### `GET /api/search?q=&tag=&difficulty=` → 200
```ts
{
  data: {
    results: Problem[]          // cap ~50
    cached: boolean
    responseTimeMs: number
  }
}
```
All query params optional. Redis cache; miss → Postgres. Redis down → still works (slower).

---

## Analytics — auth required

### `GET /api/analytics/summary` → 200
```ts
{
  data: {
    streak: number
    solvesByDifficulty: { easy: number, medium: number, hard: number }
    dueToday: number
  }
}
```

### `GET /api/analytics/heatmap?range=6m` → 200
```ts
{ data: Array<{ date: string, count: number }> }  // UTC days
```
`range`: `3m` | `6m` | `1y` (default `6m`).

### `GET /api/analytics/weak-topics` → 200
```ts
{
  data: Array<{ tag: string, avgRating: number, reviewCount: number }>
}
```
Only tags with `avgRating < 3` and `reviewCount >= 3`. Empty array if none.

---

## Auth middleware

Protected routes: verify JWT → set `req.userId`. Fail → `401 { error: { code: "UNAUTHORIZED", message } }`.

JWT payload: `{ userId, iat, exp }` · HS256 · 7-day expiry.

---

## Error codes (common)

| code | status |
|---|---|
| `VALIDATION_ERROR` | 400 |
| `UNAUTHORIZED` | 401 |
| `NOT_FOUND` | 404 |
| `CONFLICT` | 409 |
| `INTERNAL_ERROR` | 500 |
