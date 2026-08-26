import { Request, Response } from 'express';
import { AppError } from '../../lib/AppError';
import { searchProblems } from './search.service';

export async function searchProblemsHandler(req: Request, res: Response) {
  const { q, tag, difficulty } = req.query;

  let validatedDiff: 'EASY' | 'MEDIUM' | 'HARD' | undefined = undefined;
  if (difficulty) {
    const diffStr = String(difficulty).toUpperCase();
    if (diffStr === 'EASY' || diffStr === 'MEDIUM' || diffStr === 'HARD') {
      validatedDiff = diffStr;
    } else {
      throw AppError.badRequest('Difficulty must be EASY, MEDIUM, or HARD');
    }
  }

  const data = await searchProblems(
    req.userId,
    q ? String(q) : undefined,
    tag ? String(tag) : undefined,
    validatedDiff,
  );

  res.json({ data });
}
