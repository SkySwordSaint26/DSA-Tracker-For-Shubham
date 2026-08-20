---
name: review-sm2
description: >-
  Implements or tests the SM-2 spaced repetition engine, due-today queue, and
  review submit transaction. Use when working on calculateSM2, review routes,
  due list ordering, review history, or SM-2 unit tests.
---

# Review / SM-2

## Spec sources

- Algorithm table + test cases: `docs/modules.md` (Review / SM-2 Service)
- Transaction + column ownership: `docs/database.md`
- HTTP: `GET /api/reviews/due`, `POST /api/reviews/:problemId` in `docs/api.md`

## Non-negotiable

1. `calculateSM2(state, rating) → state` is a **pure function** with **zero imports**.
2. Live in `server/src/modules/review/sm2.ts` (name may match repo; keep pure).
3. Unit-test SM-2 **before** wiring the HTTP handler (Vitest). Cover:
   - First review (default EF 2.5, rep 0)
   - `rating < 3` → reset rep, interval 1, EF still recalculated (floor 1.3)
   - `rating >= 3` intervals: rep0→1, rep1→6, then `round(prev × EF)`
   - EF formula + floor at 1.3
   - Exact boundary `rating = 3`
4. `POST` review = **one transaction**: insert `reviews` (before/after snapshots) **and** update `problems` SM-2 fields. Partial write = bug.
5. Review Service owns SM-2 columns on `problems`; Problem Service must not mutate them after create defaults.
6. Due queue: `next_review_date <= now()`, order most overdue first.

## Do not

- Import Prisma/Express/Drizzle inside `calculateSM2`
- Skip rollback semantics on the frontend when rating fails (optimistic update must roll back)
