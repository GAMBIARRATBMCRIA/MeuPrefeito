import { Router } from 'express';
import { confirmHandler, removeHandler, listHandler } from './confirmation.controller';
import { authenticate } from '../../middlewares/authenticate';
import { authorize } from '../../middlewares/authorize';

const router = Router({ mergeParams: true });

router.get('/', listHandler);
router.post('/', authenticate, authorize('CITIZEN'), confirmHandler);
router.delete('/me', authenticate, authorize('CITIZEN'), removeHandler);

export default router;
