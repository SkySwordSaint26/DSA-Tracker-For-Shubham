import { z } from 'zod';

export const submitReviewSchema = z.object({
  recallRating: z.number().int().min(1).max(5),
});

export type SubmitReviewDto = z.infer<typeof submitReviewSchema>;
