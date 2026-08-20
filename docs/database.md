# DSA Tracker — Database

**Audience:** AI implementing the data layer.  
**Source of truth:** PostgreSQL via Drizzle ORM. Redis is cache only — never durable state.

---

## 1. Stack & rules

| Item | Choice |
|---|---|
| DB | PostgreSQL |
| ORM | Drizzle (`drizzle-orm` + `drizzle-kit`) |
| Driver | `pg` (`node-postgres`) |
| Schema | `server/src/db/schema.ts` (TypeScript = schema) |
| Migrations | `drizzle-kit generate` / `migrate` — forward-only in v1 |
| Client | `server/src/db/index.ts` — single `db` export |
| Timezone | All timestamps **UTC** |
| IDs | UUID (`uuid().defaultRandom()`) |
| Soft delete | None — hard delete with cascades |

**Hard rules:**
1. Postgres is the only source of truth.
2. Redis may go down; all reads/writes must still be correct via Postgres.
3. Review submit = one transaction: insert `reviews` **and** update SM-2 fields on `problems`.
4. Problem Service owns static problem fields; Review Service owns SM-2 fields on `problems` + all `reviews` rows.
5. No cross-module raw table writes — go through the owning service.
6. Import schema from `@/db/schema` — never redefine columns elsewhere.

---

## 2. ER diagram

```
users 1───* problems 1───* reviews
              │
              *───* tags
           (problem_tags)
```

---

## 3. Enums

```ts
export const difficultyEnum = pgEnum('difficulty', ['EASY', 'MEDIUM', 'HARD']);
```

API may accept `Easy` / `Medium` / `Hard`; map to enum at the boundary.

---

## 4. Tables

### 4.1 `users`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `email` | TEXT | UNIQUE, NOT NULL | |
| `password_hash` | TEXT | NOT NULL | bcrypt |
| `created_at` | TIMESTAMPTZ | NOT NULL, default `now()` | UTC |

**Writer:** Auth Service only.  
**Cardinality:** Exactly one row after bootstrap. Registration rejects if `COUNT(*) > 0`.

---

### 4.2 `problems`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → `users.id`, NOT NULL, ON DELETE CASCADE | |
| `title` | TEXT | NOT NULL | |
| `slug` | TEXT | NOT NULL | Derived from title (lowercase, hyphenated) |
| `url` | TEXT | nullable | LeetCode URL |
| `difficulty` | difficulty enum | NOT NULL | |
| `notes` | TEXT | nullable | Markdown approach notes |
| `time_taken` | INT | nullable | Minutes |
| `date_solved` | DATE | NOT NULL | Calendar date (no time) |
| `ef` | REAL | NOT NULL, default `2.5` | SM-2 easiness factor |
| `repetition_count` | INT | NOT NULL, default `0` | |
| `interval` | INT | NOT NULL, default `0` | Days (column name `interval`) |
| `next_review_date` | TIMESTAMPTZ | NOT NULL | Due immediately on create |
| `created_at` | TIMESTAMPTZ | NOT NULL, default `now()` | |
| `updated_at` | TIMESTAMPTZ | NOT NULL | Set in app on every write (Drizzle has no auto `@updatedAt`) |

**Uniques:**
- unique on `(user_id, slug)` — duplicate detect for create + CSV import

**Writers:**
| Fields | Owner |
|---|---|
| title, slug, url, difficulty, notes, time_taken, date_solved, tags | Problem Service |
| ef, repetition_count, interval, next_review_date | Review Service only |

**SM-2 defaults on create:**
```
ef = 2.5
repetition_count = 0
interval = 0
next_review_date = start of day UTC for date_solved  (due immediately / first review eligible)
```

---

### 4.3 `tags`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `name` | TEXT | UNIQUE, NOT NULL | Normalized lowercase (e.g. `arrays`) |

**Writer:** Problem Service (find-or-create on problem write).  
Global tag list (not per-user) is fine for single-user v1.

---

### 4.4 `problem_tags`

| Column | Type | Constraints |
|---|---|---|
| `problem_id` | UUID | FK → `problems.id`, ON DELETE CASCADE |
| `tag_id` | UUID | FK → `tags.id`, ON DELETE CASCADE |

**PK:** composite `(problem_id, tag_id)`  
**Writer:** Problem Service.

---

### 4.5 `reviews`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | UUID | PK | |
| `problem_id` | UUID | FK → `problems.id`, NOT NULL, ON DELETE CASCADE | |
| `recall_rating` | INT | NOT NULL, CHECK 1–5 | |
| `ef_before` | REAL | NOT NULL | Snapshot before SM-2 |
| `ef_after` | REAL | NOT NULL | Snapshot after SM-2 |
| `interval_before` | INT | NOT NULL | |
| `interval_after` | INT | NOT NULL | |
| `repetition_before` | INT | NOT NULL | |
| `repetition_after` | INT | NOT NULL | |
| `reviewed_at` | TIMESTAMPTZ | NOT NULL, default `now()` | UTC |

**Writer:** Review Service only.  
This table is the audit log. `problems` holds the materialized current SM-2 state.

---

## 5. Drizzle schema (canonical)

Implement as `server/src/db/schema.ts`:

```ts
import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  integer,
  real,
  date,
  primaryKey,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const difficultyEnum = pgEnum('difficulty', ['EASY', 'MEDIUM', 'HARD']);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const problems = pgTable(
  'problems',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    url: text('url'),
    difficulty: difficultyEnum('difficulty').notNull(),
    notes: text('notes'),
    timeTaken: integer('time_taken'),
    dateSolved: date('date_solved').notNull(),
    ef: real('ef').notNull().default(2.5),
    repetitionCount: integer('repetition_count').notNull().default(0),
    interval: integer('interval').notNull().default(0),
    nextReviewDate: timestamp('next_review_date', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('problems_user_slug_uidx').on(t.userId, t.slug),
    index('problems_user_next_review_idx').on(t.userId, t.nextReviewDate),
    index('problems_user_difficulty_idx').on(t.userId, t.difficulty),
    index('problems_user_date_solved_idx').on(t.userId, t.dateSolved),
  ],
);

export const tags = pgTable('tags', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
});

export const problemTags = pgTable(
  'problem_tags',
  {
    problemId: uuid('problem_id')
      .notNull()
      .references(() => problems.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.problemId, t.tagId] }),
    index('problem_tags_tag_idx').on(t.tagId),
  ],
);

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    problemId: uuid('problem_id')
      .notNull()
      .references(() => problems.id, { onDelete: 'cascade' }),
    recallRating: integer('recall_rating').notNull(),
    efBefore: real('ef_before').notNull(),
    efAfter: real('ef_after').notNull(),
    intervalBefore: integer('interval_before').notNull(),
    intervalAfter: integer('interval_after').notNull(),
    repetitionBefore: integer('repetition_before').notNull(),
    repetitionAfter: integer('repetition_after').notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('reviews_problem_reviewed_idx').on(t.problemId, t.reviewedAt),
    index('reviews_reviewed_at_idx').on(t.reviewedAt),
  ],
);

// Relations (for db.query.* relational API)
export const usersRelations = relations(users, ({ many }) => ({
  problems: many(problems),
}));

export const problemsRelations = relations(problems, ({ one, many }) => ({
  user: one(users, { fields: [problems.userId], references: [users.id] }),
  reviews: many(reviews),
  problemTags: many(problemTags),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  problemTags: many(problemTags),
}));

export const problemTagsRelations = relations(problemTags, ({ one }) => ({
  problem: one(problems, { fields: [problemTags.problemId], references: [problems.id] }),
  tag: one(tags, { fields: [problemTags.tagId], references: [tags.id] }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  problem: one(problems, { fields: [reviews.problemId], references: [problems.id] }),
}));
```

**Client** (`server/src/db/index.ts`):

```ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });
```

**Config** (`server/drizzle.config.ts`):

```ts
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
});
```

Enforce `recall_rating` 1–5 in Zod at the API; optionally add a DB CHECK in a custom SQL migration.

---

## 6. Indexes (must exist)

| Index | Purpose |
|---|---|
| `problems(user_id, next_review_date)` | Due-today queue |
| `problems(user_id, slug)` UNIQUE | Duplicate / import skip |
| `problems(user_id, difficulty)` | Filter + analytics |
| `problems(user_id, date_solved)` | Heatmap / solve activity |
| `problem_tags(tag_id)` | Tag filter + weak topics join |
| `reviews(problem_id, reviewed_at)` | Per-problem history |
| `reviews(reviewed_at)` | Streak / heatmap activity |

---

## 7. Cascades

| Parent delete | Children |
|---|---|
| `users` | → all `problems` |
| `problems` | → all `reviews`, all `problem_tags` |
| `tags` | → matching `problem_tags` rows only (problems stay) |

Deleting a problem removes its review history permanently. Confirm in UI before DELETE.

---

## 8. Critical queries

### Due today

```ts
import { and, eq, lte, asc } from 'drizzle-orm';

await db
  .select()
  .from(problems)
  .where(and(eq(problems.userId, userId), lte(problems.nextReviewDate, new Date())))
  .orderBy(asc(problems.nextReviewDate));
```

### Review submit (transaction)

```ts
await db.transaction(async (tx) => {
  const [row] = await tx
    .select()
    .from(problems)
    .where(eq(problems.id, problemId))
    .for('update');

  const newState = calculateSM2(
    { ef: row.ef, repetitionCount: row.repetitionCount, interval: row.interval },
    rating,
  );

  await tx.insert(reviews).values({ /* before/after snapshots */ });
  await tx
    .update(problems)
    .set({
      ef: newState.ef,
      repetitionCount: newState.repetitionCount,
      interval: newState.interval,
      nextReviewDate: /* now + interval days UTC */,
      updatedAt: new Date(),
    })
    .where(eq(problems.id, problemId));
});
```

### Search (cache miss)

Filter by `userId`, optional `ilike` on title, optional difficulty, optional tag via `problemTags` JOIN. Order by `dateSolved` DESC. Cap results (e.g. 50).

### Weak topics / heatmap / streak

Use `db.execute(sql\`...\`)` with the SQL below (aggregations are clearer as raw SQL than the query builder).

```sql
-- weak topics
SELECT t.name AS tag,
       AVG(r.recall_rating)::float AS avg_rating,
       COUNT(r.id)::int AS review_count
FROM reviews r
JOIN problems p ON p.id = r.problem_id
JOIN problem_tags pt ON pt.problem_id = p.id
JOIN tags t ON t.id = pt.tag_id
WHERE p.user_id = $1
GROUP BY t.name
HAVING AVG(r.recall_rating) < 3.0
   AND COUNT(r.id) >= 3
ORDER BY avg_rating ASC;
```

Constants: `WEAK_THRESHOLD = 3.0`, `MIN_SAMPLE_SIZE = 3`.

### Solves by difficulty

```ts
await db
  .select({ difficulty: problems.difficulty, count: sql<number>`count(*)::int` })
  .from(problems)
  .where(eq(problems.userId, userId))
  .groupBy(problems.difficulty);
```

### Heatmap

Union `problems.date_solved` and `DATE(reviews.reviewed_at AT TIME ZONE 'UTC')`, bucket by date, count in range (e.g. last 6 months) via `db.execute(sql\`...\`)`.

### Streak

Consecutive UTC calendar days with ≥1 solve **or** review, ending at today (UTC) or yesterday if today is empty yet. Empty history → streak `0`.

---

## 9. Ownership matrix

| Table / fields | Auth | Problem | Review | Import | Search | Analytics |
|---|---|---|---|---|---|---|
| `users` | RW | — | — | — | — | — |
| `problems` static fields | — | RW | R | via Problem | R | R |
| `problems` SM-2 fields | — | R (create defaults only) | RW | — | — | R |
| `tags` / `problem_tags` | — | RW | R | via Problem | R | R |
| `reviews` | — | — | RW | — | — | R |

Import never writes SQL directly — always Problem Service create.

---

## 10. Redis (not in schema)

| Concern | Value |
|---|---|
| Role | Search result cache only |
| Key | `search:{userId}:{sha256(normalizedQueryParams)}` |
| TTL | 1 hour |
| Invalidation | On any problem write: delete all `search:{userId}:*` |
| Failure | Miss → Postgres; never fail the request |

Do not store sessions, JWTs, or SM-2 state in Redis.

---

## 11. Seed / first-run

1. Empty DB is valid.
2. No seed user — registration creates the only user.
3. Optional: seed common tags (`arrays`, `dp`, `graphs`, …) — not required; find-or-create on write is enough.

---

## 12. Env & scripts

```
DATABASE_URL=postgresql://USER:PASS@HOST:5432/dsa_tracker
```

Suggested `package.json` scripts:

```json
{
  "db:generate": "drizzle-kit generate",
  "db:migrate": "drizzle-kit migrate",
  "db:studio": "drizzle-kit studio"
}
```

Local: Postgres from `docker-compose`. Production: Railway managed Postgres.  
Migrations SQL land in `server/drizzle/`.

---

## 13. Migration checklist

- [ ] `schema.ts` matches this doc; `drizzle-kit generate` creates initial migration
- [ ] Run migrate against empty Postgres
- [ ] Verify indexes (`\d problems`, `\d reviews` in psql or Drizzle Studio)
- [ ] Confirm CASCADE delete problem → reviews gone
- [ ] Confirm unique `(user_id, slug)` rejects duplicates
- [ ] Integration test: review submit rolls back both tables on mid-txn failure
- [ ] Integration test: search works with Redis disabled
- [ ] Always set `updatedAt` in app code on problem updates
