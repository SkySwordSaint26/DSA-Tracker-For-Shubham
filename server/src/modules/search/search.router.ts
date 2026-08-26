import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import { searchProblemsHandler } from './search.controller';

const router = Router();
router.use(authenticate);

router.get('/', searchProblemsHandler);

export { router as searchRouter };
