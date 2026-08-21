import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import {
  createProblemHandler,
  listProblemsHandler,
  getProblemHandler,
  updateProblemHandler,
  deleteProblemHandler,
} from './problems.controller';

const router = Router();

// All problems routes require authentication
router.use(authenticate);

router.post('/', createProblemHandler);
router.get('/', listProblemsHandler);
router.get('/:id', getProblemHandler);
router.put('/:id', updateProblemHandler);
router.delete('/:id', deleteProblemHandler);

export { router as problemsRouter };
