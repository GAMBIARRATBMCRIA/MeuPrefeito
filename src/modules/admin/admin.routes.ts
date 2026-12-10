import { Router } from 'express';
import { listOccurrencesHandler, updateStatusHandler, registerResolutionHandler, listContestedHandler, dashboardHandler } from './admin.controller';
import { authenticate } from '../../middlewares/authenticate';
import { authorize } from '../../middlewares/authorize';

const router = Router();
router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', dashboardHandler);
router.get('/occurrences/contested', listContestedHandler);
router.get('/occurrences', listOccurrencesHandler);
router.patch('/occurrences/:id/status', updateStatusHandler);
router.post('/occurrences/:id/resolution', registerResolutionHandler);

export default router;
