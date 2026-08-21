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

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const difficultyEnum = pgEnum('difficulty', ['EASY', 'MEDIUM', 'HARD']);

// ---------------------------------------------------------------------------
// users
// ---------------------------------------------------------------------------
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// problems
// ---------------------------------------------------------------------------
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
    // SM-2 state (owned by Review Service after creation)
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

// ---------------------------------------------------------------------------
// tags
// ---------------------------------------------------------------------------
export const tags = pgTable('tags', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull().unique(),
});

// ---------------------------------------------------------------------------
// problem_tags
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// reviews
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// Relations (for db.query.* relational API)
// ---------------------------------------------------------------------------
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
