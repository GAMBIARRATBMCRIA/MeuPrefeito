import { Router } from 'express';
import { voteHandler, summaryHandler } from './validation.controller';
import { authenticate } from '../../middlewares/authenticate';
import { authorize } from '../../middlewares/authorize';

const router = Router({ mergeParams: true });

router.get('/', summaryHandler);
router.post('/', authenticate, authorize('CITIZEN'), voteHandler);

export default router;
