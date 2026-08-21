import { z } from 'zod';

const difficultyEnum = z.enum(['EASY', 'MEDIUM', 'HARD']);
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createProblemSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  url: z.string().url('Invalid URL').optional(),
  difficulty: difficultyEnum,
  notes: z.string().optional(),
  timeTaken: z.number().int().positive().optional(),
  dateSolved: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
  tags: z.array(z.string().min(1)).optional().default([]),
});

export const updateProblemSchema = z.object({
  title: z.string().min(1).optional(),
  url: z.string().url('Invalid URL').nullable().optional(),
  difficulty: difficultyEnum.optional(),
  notes: z.string().nullable().optional(),
  timeTaken: z.number().int().positive().nullable().optional(),
  dateSolved: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD').optional(),
  tags: z.array(z.string().min(1)).optional(),
});

export const listProblemsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateProblemDto = z.infer<typeof createProblemSchema>;
export type UpdateProblemDto = z.infer<typeof updateProblemSchema>;
export type ListProblemsDto = z.infer<typeof listProblemsSchema>;
