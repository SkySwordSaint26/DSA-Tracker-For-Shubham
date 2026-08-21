import { Request, Response } from 'express';
import { AppError } from '../../lib/AppError';
import { submitReviewSchema } from './review.schemas';
import { getDueReviews, submitReview } from './review.service';

/**
 * GET /api/reviews/due
 * Returns all due problems for the authenticated user, most overdue first.
 */
export async function getDueReviewsHandler(req: Request, res: Response) {
  const data = await getDueReviews(req.userId);
  res.json({ data });
}

/**
 * POST /api/reviews/:problemId
 * Submits a recall rating, updates SM-2 state atomically.
 */
export async function submitReviewHandler(req: Request, res: Response) {
  const parsed = submitReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    throw AppError.badRequest('Validation error', parsed.error.flatten());
  }

  const data = await submitReview(req.userId, req.params.problemId as string, parsed.data.recallRating);
  res.json({ data });
}
