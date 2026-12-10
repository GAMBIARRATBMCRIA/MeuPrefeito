import { Request, Response } from 'express';
import { updateStatusSchema, createResolutionSchema } from './admin.schema';
import * as adminService from './admin.service';
import { listOccurrenceSchema } from '../occurrences/occurrence.schema';

export async function listOccurrencesHandler(req: Request, res: Response) {
  const params = listOccurrenceSchema.parse(req.query);
  const result = await adminService.listOccurrences(params);
  res.json(result);
}

export async function updateStatusHandler(req: Request, res: Response) {
  const data = updateStatusSchema.parse(req.body);
  const result = await adminService.updateStatus(req.params['id'] as string, data, req.user!.sub);
  res.json(result);
}

export async function registerResolutionHandler(req: Request, res: Response) {
  const data = createResolutionSchema.parse(req.body);
  const result = await adminService.registerResolution(req.params['id'] as string, data, req.user!.sub);
  res.status(201).json(result);
}

export async function listContestedHandler(_req: Request, res: Response) {
  const result = await adminService.listContested();
  res.json(result);
}

export async function dashboardHandler(_req: Request, res: Response) {
  const result = await adminService.getDashboard();
  res.json(result);
}
