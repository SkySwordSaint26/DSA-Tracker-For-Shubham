import { db } from '../../db';
import { problems, tags, problemTags } from '../../db/schema';
import { eq, and } from 'drizzle-orm';
import { invalidateSearchCache } from '../search/search.cache';

export interface CsvRow {
  title: string;
  url?: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  notes?: string;
  timeTaken?: number;
  dateSolved: string;
  tags: string[];
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function toSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export function parseCsv(content: string) {
  const lines = content.split(/\r?\n/);
  if (lines.length === 0 || !lines[0]) {
    return { rows: [], errors: [{ row: 1, reason: 'Empty file or missing headers' }] };
  }

  const headers = parseCsvLine(lines[0]).map(h => h.trim().toLowerCase());
  
  const titleIdx = headers.findIndex(h => h.includes('title') || h === 'question' || h === 'problem');
  const urlIdx = headers.findIndex(h => h.includes('url') || h === 'link' || h === 'href');
  const diffIdx = headers.findIndex(h => h.includes('difficulty') || h === 'diff');
  const notesIdx = headers.findIndex(h => h.includes('notes') || h === 'note' || h === 'approach');
  const timeIdx = headers.findIndex(h => h.includes('time') || h.includes('duration') || h.includes('minutes'));
  const dateIdx = headers.findIndex(h => h.includes('date') || h.includes('solved') || h === 'when');
  const tagsIdx = headers.findIndex(h => h.includes('tags') || h === 'tag' || h === 'topics');

  if (titleIdx === -1) {
    return { rows: [], errors: [{ row: 1, reason: 'Missing required "title" column' }] };
  }
  if (diffIdx === -1) {
    return { rows: [], errors: [{ row: 1, reason: 'Missing required "difficulty" column' }] };
  }
  if (dateIdx === -1) {
    return { rows: [], errors: [{ row: 1, reason: 'Missing required "date solved" column' }] };
  }

  const rows: CsvRow[] = [];
  const errors: { row: number, reason: string }[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    try {
      const cells = parseCsvLine(line);
      const rowNum = i + 1;

      const title = cells[titleIdx]?.trim();
      const rawDiff = cells[diffIdx]?.trim().toUpperCase();
      const rawDate = cells[dateIdx]?.trim();

      if (!title) {
        errors.push({ row: rowNum, reason: 'Title is empty' });
        continue;
      }

      let difficulty: 'EASY' | 'MEDIUM' | 'HARD';
      if (rawDiff === 'EASY' || rawDiff === 'MEDIUM' || rawDiff === 'HARD') {
        difficulty = rawDiff;
      } else {
        errors.push({ row: rowNum, reason: `Invalid difficulty "${rawDiff}"` });
        continue;
      }

      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!rawDate || !dateRegex.test(rawDate)) {
        errors.push({ row: rowNum, reason: `Invalid date format "${rawDate}"` });
        continue;
      }

      const url = urlIdx !== -1 ? cells[urlIdx]?.trim() || undefined : undefined;
      if (url) {
        try {
          new URL(url);
        } catch {
          errors.push({ row: rowNum, reason: `Invalid URL format "${url}"` });
          continue;
        }
      }

      const notes = notesIdx !== -1 ? cells[notesIdx]?.trim() || undefined : undefined;
      
      let timeTaken: number | undefined;
      if (timeIdx !== -1 && cells[timeIdx]) {
        const parsedTime = parseInt(cells[timeIdx].trim(), 10);
        if (!isNaN(parsedTime) && parsedTime > 0) {
          timeTaken = parsedTime;
        }
      }

      const tagsList = tagsIdx !== -1 && cells[tagsIdx]
        ? cells[tagsIdx].split(/[,;]/).map(t => t.trim().toLowerCase()).filter(t => t.length > 0)
        : [];

      rows.push({
        title,
        url,
        difficulty,
        notes,
        timeTaken,
        dateSolved: rawDate,
        tags: tagsList
      });
    } catch (e: any) {
      errors.push({ row: i + 1, reason: `Parse error: ${e.message || 'Unknown error'}` });
    }
  }

  return { rows, errors };
}

export async function commitImport(userId: string, rows: CsvRow[]) {
  let imported = 0;
  let skipped = 0;

  // Run in a single transaction
  await db.transaction(async (tx) => {
    // Load existing slugs to skip duplicate entries
    const existing = await tx
      .select({ slug: problems.slug })
      .from(problems)
      .where(eq(problems.userId, userId));
    const existingSlugs = new Set(existing.map((e) => e.slug));
    const processedSlugs = new Set<string>();

    for (const row of rows) {
      const slug = toSlug(row.title);

      if (existingSlugs.has(slug) || processedSlugs.has(slug)) {
        skipped++;
        continue;
      }

      processedSlugs.add(slug);

      // Create problem entry
      const nextReviewDate = new Date(`${row.dateSolved}T00:00:00Z`);
      const [insertedProblem] = await tx
        .insert(problems)
        .values({
          userId,
          title: row.title,
          slug,
          url: row.url || null,
          difficulty: row.difficulty,
          notes: row.notes || null,
          timeTaken: row.timeTaken || null,
          dateSolved: row.dateSolved,
          ef: 2.5,
          repetitionCount: 0,
          interval: 0,
          nextReviewDate,
        })
        .returning({ id: problems.id });

      // Resolve tag relations
      if (row.tags.length > 0) {
        for (const tagName of row.tags) {
          const normalizedTag = tagName.toLowerCase().trim();
          let [existingTag] = await tx
            .select({ id: tags.id })
            .from(tags)
            .where(eq(tags.name, normalizedTag));
          
          let tagId = existingTag?.id;
          if (!tagId) {
            const [newTag] = await tx
              .insert(tags)
              .values({ name: normalizedTag })
              .returning({ id: tags.id });
            tagId = newTag.id;
          }

          await tx.insert(problemTags).values({
            problemId: insertedProblem.id,
            tagId,
          });
        }
      }

      imported++;
    }
  });

  await invalidateSearchCache(userId);

  return { imported, skipped };
}
