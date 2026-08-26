import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../../middleware/authenticate';
import { importCsvHandler } from './import.controller';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(authenticate);

// multipart upload key: "file"
router.post('/csv', upload.single('file'), importCsvHandler);

export { router as importRouter };
