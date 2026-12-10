import { Router } from 'express';
import { listCategoriesHandler } from './categories.controller';
import { authenticate } from '../../middlewares/authenticate';

const router = Router();

router.get('/', authenticate, listCategoriesHandler);

export default router;
