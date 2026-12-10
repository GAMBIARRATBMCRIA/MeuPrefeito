import { Router } from 'express';
import { voteHandler, summaryHandler } from './validation.controller';
import { authenticate } from '../../middlewares/authenticate';
import { authorize } from '../../middlewares/authorize';
import { optionalAuthenticate } from '../../middlewares/optionalAuthenticate';

const router = Router({ mergeParams: true });

router.get('/', optionalAuthenticate, summaryHandler);
router.post('/', authenticate, authorize('CITIZEN'), voteHandler);

export default router;
