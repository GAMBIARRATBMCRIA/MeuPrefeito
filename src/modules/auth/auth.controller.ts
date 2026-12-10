import { Request, Response } from 'express';
import { loginSchema, registerSchema } from './auth.schema';
import * as authService from './auth.service';

export async function loginHandler(req: Request, res: Response) {
  const data = loginSchema.parse(req.body);
  const result = await authService.login(data);
  res.json(result);
}

export async function registerHandler(req: Request, res: Response) {
  const data = registerSchema.parse(req.body);
  const result = await authService.register(data);
  res.status(201).json(result);
}

export async function meHandler(req: Request, res: Response) {
  const user = await authService.me(req.user!.sub);
  res.json(user);
}
