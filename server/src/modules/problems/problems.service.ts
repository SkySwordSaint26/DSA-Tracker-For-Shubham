import { eq, and, sql, count, asc } from 'drizzle-orm';
import { db } from '../../db';
import { problems, tags, problemTags } from '../../db/schema';
import { AppError } from '../../lib/AppError';
import { invalidateSearchCache } from '../search/search.cache';
import type { CreateProblemDto, UpdateProblemDto, ListProblemsDto } from './problems.schemas';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Derives a URL-friendly slug from a problem title */
function toSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

/**
 * Find-or-create tags by name (normalized to lowercase).
 * Returns an array of tag UUIDs.
 */
async function resolveTagIds(tagNames: string[]): Promise<string[]> {
  if (tagNames.length === 0) return [];

  const normalized = [...new Set(tagNames.map((t) => t.toLowerCase().trim()))];
  const tagIds: string[] = [];

  for (const name of normalized) {
    // Try to find existing tag first
    const [existing] = await db.select({ id: tags.id }).from(tags).where(eq(tags.name, name));
    if (existing) {
      tagIds.push(existing.id);
    } else {
      const [created] = await db.insert(tags).values({ name }).returning({ id: tags.id });
      tagIds.push(created.id);
    }
  }

  return tagIds;
}

/**
 * Fetches tag names for a problem.
 */
async function getTagNames(problemId: string): Promise<string[]> {
  const rows = await db
    .select({ name: tags.name })
    .from(problemTags)
    .innerJoin(tags, eq(problemTags.tagId, tags.id))
    .where(eq(problemTags.problemId, problemId));
  return rows.map((r) => r.name);
}

/**
 * Replaces the tag associations for a problem.
 */
async function replaceTags(problemId: string, tagIds: string[]): Promise<void> {
  await db.delete(problemTags).where(eq(problemTags.problemId, problemId));
  if (tagIds.length > 0) {
    await db
      .insert(problemTags)
      .values(tagIds.map((tagId) => ({ problemId, tagId })));
  }
}

// ---------------------------------------------------------------------------
// Problem shape returned to callers
// ---------------------------------------------------------------------------
type ProblemRow = typeof problems.$inferSelect;

function formatProblem(row: ProblemRow, tagNames: string[]) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    url: row.url,
    difficulty: row.difficulty,
    notes: row.notes,
    timeTaken: row.timeTaken,
    dateSolved: row.dateSolved,
    tags: tagNames,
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

export async function createProblem(userId: string, dto: CreateProblemDto) {
  const slug = toSlug(dto.title);

  // Check for duplicate (userId, slug)
  const [existing] = await db
    .select({ id: problems.id })
    .from(problems)
    .where(and(eq(problems.userId, userId), eq(problems.slug, slug)));

  if (existing) {
    throw AppError.conflict(`A problem with slug "${slug}" already exists`);
  }

  // next_review_date = start of the solved day (UTC) so it's immediately due
  const nextReviewDate = new Date(`${dto.dateSolved}T00:00:00Z`);

  const [row] = await db
    .insert(problems)
    .values({
      userId,
      title: dto.title,
      slug,
      url: dto.url ?? null,
      difficulty: dto.difficulty,
      notes: dto.notes ?? null,
      timeTaken: dto.timeTaken ?? null,
      dateSolved: dto.dateSolved,
      ef: 2.5,
      repetitionCount: 0,
      interval: 0,
      nextReviewDate,
    })
    .returning();

  const tagIds = await resolveTagIds(dto.tags ?? []);
  await replaceTags(row.id, tagIds);

  await invalidateSearchCache(userId);

  const tagNames = await getTagNames(row.id);
  return formatProblem(row, tagNames);
}

export async function getProblemById(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(problems)
    .where(and(eq(problems.id, id), eq(problems.userId, userId)));

  if (!row) throw AppError.notFound('Problem');

  const tagNames = await getTagNames(id);
  return formatProblem(row, tagNames);
}

export async function updateProblem(userId: string, id: string, dto: UpdateProblemDto) {
  const [existing] = await db
    .select()
    .from(problems)
    .where(and(eq(problems.id, id), eq(problems.userId, userId)));

  if (!existing) throw AppError.notFound('Problem');

  // Recalculate slug if title changed
  const newSlug = dto.title ? toSlug(dto.title) : undefined;

  // Check for slug conflict if slug changed
  if (newSlug && newSlug !== existing.slug) {
    const [conflict] = await db
      .select({ id: problems.id })
      .from(problems)
      .where(and(eq(problems.userId, userId), eq(problems.slug, newSlug)));
    if (conflict) {
      throw AppError.conflict(`A problem with slug "${newSlug}" already exists`);
    }
  }

  const [updated] = await db
    .update(problems)
    .set({
      ...(dto.title !== undefined && { title: dto.title }),
      ...(newSlug !== undefined && { slug: newSlug }),
      ...(dto.url !== undefined && { url: dto.url }),
      ...(dto.difficulty !== undefined && { difficulty: dto.difficulty }),
      ...(dto.notes !== undefined && { notes: dto.notes }),
      ...(dto.timeTaken !== undefined && { timeTaken: dto.timeTaken }),
      ...(dto.dateSolved !== undefined && { dateSolved: dto.dateSolved }),
      updatedAt: new Date(),
    })
    .where(and(eq(problems.id, id), eq(problems.userId, userId)))
    .returning();

  // Update tags if provided
  if (dto.tags !== undefined) {
    const tagIds = await resolveTagIds(dto.tags);
    await replaceTags(id, tagIds);
  }

  await invalidateSearchCache(userId);

  const tagNames = await getTagNames(id);
  return formatProblem(updated, tagNames);
}

export async function deleteProblem(userId: string, id: string): Promise<void> {
  const [existing] = await db
    .select({ id: problems.id })
    .from(problems)
    .where(and(eq(problems.id, id), eq(problems.userId, userId)));

  if (!existing) throw AppError.notFound('Problem');

  await db.delete(problems).where(eq(problems.id, id));

  await invalidateSearchCache(userId);
}

export async function listProblems(userId: string, dto: ListProblemsDto) {
  const { page, limit } = dto;
  const offset = (page - 1) * limit;

  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(problems)
      .where(eq(problems.userId, userId))
      .orderBy(asc(problems.dateSolved))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: count() })
      .from(problems)
      .where(eq(problems.userId, userId)),
  ]);

  const total = totalResult[0]?.total ?? 0;

  const formatted = await Promise.all(
    rows.map(async (row) => {
      const tagNames = await getTagNames(row.id);
      return formatProblem(row, tagNames);
    }),
  );

  return {
    data: formatted,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
