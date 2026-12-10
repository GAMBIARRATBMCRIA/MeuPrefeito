import { Router } from 'express';
import { uploadHandler } from './upload.controller';
import { authenticate } from '../../middlewares/authenticate';

const router = Router();

router.post('/', authenticate, uploadHandler);

export default router;
