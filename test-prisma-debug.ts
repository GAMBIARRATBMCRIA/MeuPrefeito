import { PrismaClient } from './src/generated/prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { pathToFileURL } from 'url';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'dev.db');
const dbUrl = pathToFileURL(dbPath).href;
console.log('dbUrl:', dbUrl);

const adapter = new PrismaLibSql({ url: dbUrl });
const prisma = new PrismaClient({ adapter } as any);
console.log('prisma created');

prisma.category.findMany()
  .then(r => { console.log('categories:', r.length); process.exit(0); })
  .catch(e => { console.error('error:', e.message, 'code:', e.code); process.exit(1); });
