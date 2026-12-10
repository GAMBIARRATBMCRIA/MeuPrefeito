import { Router } from 'express';
import { myOccurrencesHandler, myConfirmationsHandler } from './user.controller';
import { authenticate } from '../../middlewares/authenticate';

const router = Router();

router.get('/me/occurrences', authenticate, myOccurrencesHandler);
router.get('/me/confirmations', authenticate, myConfirmationsHandler);

export default router;
