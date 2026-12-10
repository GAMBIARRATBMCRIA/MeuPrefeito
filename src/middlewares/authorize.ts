import { Request, Response, NextFunction } from 'express';
import { AppError } from '../shared/errors/AppError';

export function authorize(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError('Acesso negado.', 403, 'FORBIDDEN');
    }
    next();
  };
}
