import { PrismaClient } from '../generated/prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { pathToFileURL } from 'url';
import * as path from 'path';
import { env } from '../config/env';

function resolveDbUrl(raw: string): string {
  if (raw.startsWith('file:./') || raw.startsWith('file:../')) {
    return pathToFileURL(path.resolve(process.cwd(), raw.replace(/^file:/, ''))).href;
  }
  return raw;
}

function createPrismaClient() {
  const adapter = new PrismaLibSql({ url: resolveDbUrl(env.DATABASE_URL) });
  return new PrismaClient({ adapter });
}

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
