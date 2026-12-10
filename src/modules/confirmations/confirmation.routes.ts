import { Router } from 'express';
import { confirmHandler, removeHandler, listHandler } from './confirmation.controller';
import { authenticate } from '../../middlewares/authenticate';
import { authorize } from '../../middlewares/authorize';
import { optionalAuthenticate } from '../../middlewares/optionalAuthenticate';

const router = Router({ mergeParams: true });

router.get('/', optionalAuthenticate, listHandler);
router.post('/', authenticate, authorize('CITIZEN'), confirmHandler);
router.delete('/me', authenticate, authorize('CITIZEN'), removeHandler);

export default router;
