import { and, asc, eq, lte } from 'drizzle-orm';
import { db } from '../../db';
import { problems, reviews } from '../../db/schema';
import { AppError } from '../../lib/AppError';
import { calculateSM2 } from './sm2';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type ProblemRow = typeof problems.$inferSelect;

function formatProblem(row: ProblemRow) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    url: row.url,
    difficulty: row.difficulty,
    notes: row.notes,
    timeTaken: row.timeTaken,
    dateSolved: row.dateSolved,
    ef: row.ef,
    repetitionCount: row.repetitionCount,
    interval: row.interval,
    nextReviewDate: row.nextReviewDate.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Service functions
// ---------------------------------------------------------------------------

/**
 * Returns all problems whose nextReviewDate <= now, ordered most-overdue first
 * (ascending by nextReviewDate = smallest/oldest date first).
 */
export async function getDueReviews(userId: string) {
  const now = new Date();

  const rows = await db
    .select()
    .from(problems)
    .where(and(eq(problems.userId, userId), lte(problems.nextReviewDate, now)))
    .orderBy(asc(problems.nextReviewDate)); // oldest nextReviewDate = most overdue

  return rows.map((row) => ({
    problem: formatProblem(row),
    daysPastDue: Math.floor(
      (now.getTime() - row.nextReviewDate.getTime()) / (1000 * 60 * 60 * 24),
    ),
  }));
}

/**
 * Submit a recall rating for a problem.
 *
 * Atomically:
 *   1. Insert a row into `reviews` capturing before/after SM-2 snapshots.
 *   2. Update the SM-2 state fields on `problems`.
 *
 * Partial write (review logged but problem stale, or vice-versa) is a data
 * integrity bug — the transaction guarantees it cannot happen.
 */
export async function submitReview(
  userId: string,
  problemId: string,
  recallRating: number,
) {
  // Fetch problem and verify ownership
  const [problem] = await db
    .select()
    .from(problems)
    .where(and(eq(problems.id, problemId), eq(problems.userId, userId)));

  if (!problem) throw AppError.notFound('Problem');

  const before = {
    ef: problem.ef,
    repetitionCount: problem.repetitionCount,
    interval: problem.interval,
  };

  const after = calculateSM2(before, recallRating);

  // Next review date = today UTC + interval days
  const nextReviewDate = new Date();
  nextReviewDate.setUTCDate(nextReviewDate.getUTCDate() + after.interval);
  // Normalize to start of UTC day for consistent due-queue comparisons
  nextReviewDate.setUTCHours(0, 0, 0, 0);

  await db.transaction(async (tx) => {
    await tx.insert(reviews).values({
      problemId,
      recallRating,
      efBefore: before.ef,
      efAfter: after.ef,
      intervalBefore: before.interval,
      intervalAfter: after.interval,
      repetitionBefore: before.repetitionCount,
      repetitionAfter: after.repetitionCount,
    });

    await tx
      .update(problems)
      .set({
        ef: after.ef,
        repetitionCount: after.repetitionCount,
        interval: after.interval,
        nextReviewDate,
        updatedAt: new Date(),
      })
      .where(eq(problems.id, problemId));
  });

  return {
    ef: after.ef,
    interval: after.interval,
    nextReviewDate: nextReviewDate.toISOString(),
    repetitionCount: after.repetitionCount,
  };
}
