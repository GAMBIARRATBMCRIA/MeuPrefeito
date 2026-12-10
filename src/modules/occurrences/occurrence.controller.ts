import { Request, Response } from 'express';
import { createOccurrenceSchema, listOccurrenceSchema } from './occurrence.schema';
import * as occurrenceService from './occurrence.service';

export async function listHandler(req: Request, res: Response) {
  const params = listOccurrenceSchema.parse(req.query);
  const result = await occurrenceService.list(params);
  res.json(result);
}

export async function createHandler(req: Request, res: Response) {
  const data = createOccurrenceSchema.parse(req.body);
  const occurrence = await occurrenceService.create(data, req.user!.sub);
  res.status(201).json(occurrence);
}

export async function findByIdHandler(req: Request, res: Response) {
  const occurrence = await occurrenceService.findById(req.params['id'] as string);
  res.json(occurrence);
}

export async function mapHandler(req: Request, res: Response) {
  const category = typeof req.query['category'] === 'string' ? req.query['category'] : undefined;
  const status = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
  const result = await occurrenceService.findForMap({ category, status });
  res.json(result);
}

export async function historyHandler(req: Request, res: Response) {
  const history = await occurrenceService.getHistory(req.params['id'] as string);
  res.json(history);
}
