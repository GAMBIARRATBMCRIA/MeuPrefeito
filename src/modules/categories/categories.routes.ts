import { Router } from 'express';
import { listCategoriesHandler } from './categories.controller';

const router = Router();

router.get('/', listCategoriesHandler);

export default router;
