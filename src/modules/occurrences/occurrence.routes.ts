import { Router } from 'express';
import { listHandler, createHandler, findByIdHandler, mapHandler, historyHandler } from './occurrence.controller';
import { authenticate } from '../../middlewares/authenticate';
import confirmationRoutes from '../confirmations/confirmation.routes';
import validationRoutes from '../validations/validation.routes';

const router = Router();

// /map must be before /:id to avoid "map" being captured as id
router.get('/map', mapHandler);
router.get('/', listHandler);
router.post('/', authenticate, createHandler);
router.get('/:id', findByIdHandler);
router.get('/:id/history', historyHandler);
router.use('/:occurrenceId/confirmations', confirmationRoutes);
router.use('/:occurrenceId/validations', validationRoutes);

export default router;
