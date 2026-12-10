import { Request, Response } from 'express';
import { createValidationSchema } from './validation.schema';
import * as validationService from './validation.service';

export async function voteHandler(req: Request, res: Response) {
  const data = createValidationSchema.parse(req.body);
  const result = await validationService.vote(req.params['occurrenceId'] as string, req.user!.sub, data);
  res.status(201).json(result);
}

export async function summaryHandler(req: Request, res: Response) {
  const result = await validationService.getVoteSummary(req.params['occurrenceId'] as string, req.user?.sub);
  res.json(result);
}
