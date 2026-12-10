import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { JwtPayload } from './authenticate';

// Preenche req.user se houver um Bearer válido; caso contrário segue como anônimo.
export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(auth.slice(7), env.JWT_SECRET) as JwtPayload;
    } catch {
      // token inválido: rota pública, segue sem usuário
    }
  }
  next();
}
