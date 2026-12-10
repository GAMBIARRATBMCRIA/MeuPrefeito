import { Request, Response } from 'express';
import * as userService from './user.service';

export async function myOccurrencesHandler(req: Request, res: Response) {
  const result = await userService.myOccurrences(req.user!.sub);
  res.json(result);
}

export async function myConfirmationsHandler(req: Request, res: Response) {
  const result = await userService.myConfirmations(req.user!.sub);
  res.json(result);
}
