import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { getDueReviewsHandler, submitReviewHandler } from './review.controller';

const router = Router();

// All review routes require authentication
router.use(authenticate);

router.get('/due', getDueReviewsHandler);
router.post('/:problemId', submitReviewHandler);

export { router as reviewsRouter };
