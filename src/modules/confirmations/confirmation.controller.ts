import { Request, Response } from 'express';
import * as confirmationService from './confirmation.service';

export async function confirmHandler(req: Request, res: Response) {
  const result = await confirmationService.confirm(req.params['occurrenceId'] as string, req.user!.sub);
  res.status(201).json(result);
}

export async function removeHandler(req: Request, res: Response) {
  const result = await confirmationService.remove(req.params['occurrenceId'] as string, req.user!.sub);
  res.json(result);
}

export async function listHandler(req: Request, res: Response) {
  const result = await confirmationService.list(req.params['occurrenceId'] as string, req.user?.sub);
  res.json(result);
}
