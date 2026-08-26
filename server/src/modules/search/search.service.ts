import { db } from '../../db';
import { problems, problemTags, tags } from '../../db/schema';
import { getRedis } from '../../lib/redis';
import { eq, and, sql } from 'drizzle-orm';

/**
 * Searches problems by title, tag, or difficulty.
 *
 * Performance is optimized using Redis caching. Safe fallback to PostgreSQL
 * occurs if Redis is unavailable. Cache is flushed on write operations.
 */
export async function searchProblems(
  userId: string,
  q?: string,
  tag?: string,
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD',
) {
  const startTime = Date.now();
  const redis = getRedis();

  // Create unified cache key
  const cacheKey = `search:${userId}:q=${q || ''}:tag=${tag || ''}:diff=${difficulty || ''}`;

  // Try Redis cache if available
  if (redis) {
    try {
      const cachedData = await redis.get(cacheKey);
      if (cachedData) {
        return {
          results: JSON.parse(cachedData),
          cached: true,
          responseTimeMs: Date.now() - startTime,
        };
      }
    } catch (err) {
      console.warn('[search] Redis get error (non-fatal):', err);
    }
  }

  // Fallback to Postgres Drizzle relational query
  const rows = await db.query.problems.findMany({
    where: (prob, { and, eq, ilike }) => {
      const conds = [eq(prob.userId, userId)];
      if (q) {
        conds.push(ilike(prob.title, `%${q}%`));
      }
      if (difficulty) {
        conds.push(eq(prob.difficulty, difficulty));
      }
      if (tag) {
        conds.push(
          sql`exists (
            select 1 from ${problemTags} pt
            join ${tags} t on t.id = pt.tag_id
            where pt.problem_id = ${prob.id}
              and t.name = ${tag.toLowerCase().trim()}
          )`,
        );
      }
      return and(...conds);
    },
    with: {
      problemTags: {
        with: {
          tag: true,
        },
      },
    },
    orderBy: (prob, { desc }) => [desc(prob.dateSolved)],
    limit: 50,
  });

  // Map result to match API expected shape
  const formattedResults = rows.map((row) => ({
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
    tags: row.problemTags.map((pt) => pt.tag.name),
  }));

  // Populate cache
  if (redis) {
    try {
      await redis.set(cacheKey, JSON.stringify(formattedResults), 'EX', 3600);
    } catch (err) {
      console.warn('[search] Redis set error (non-fatal):', err);
    }
  }

  return {
    results: formattedResults,
    cached: false,
    responseTimeMs: Date.now() - startTime,
  };
}
