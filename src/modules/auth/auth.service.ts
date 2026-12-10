import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../lib/prisma';
import { env } from '../../config/env';
import { AppError } from '../../shared/errors/AppError';
import type { LoginInput, RegisterInput } from './auth.schema';

function signToken(userId: string, role: string) {
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
}

export async function login({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcryptjs.compare(password, user.passwordHash))) {
    throw new AppError('Credenciais inválidas.', 401, 'INVALID_CREDENTIALS');
  }
  const token = signToken(user.id, user.role);
  return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

export async function register({ name, email, password }: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('E-mail já cadastrado.', 409, 'EMAIL_CONFLICT');
  }
  const passwordHash = await bcryptjs.hash(password, 10);
  const user = await prisma.user.create({ data: { name, email, passwordHash } });
  const token = signToken(user.id, user.role);
  return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  if (!user) throw new AppError('Usuário não encontrado.', 404, 'NOT_FOUND');
  return user;
}
