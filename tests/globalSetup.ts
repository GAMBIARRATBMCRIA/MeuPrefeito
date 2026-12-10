import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

export async function setup() {
  // Apply migrations to test DB via DATABASE_URL env override
  execSync('npx prisma migrate deploy', {
    stdio: 'pipe',
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
  });
}

export async function teardown() {
  const testDbPath = path.resolve(process.cwd(), 'test.db');
  if (fs.existsSync(testDbPath)) {
    fs.unlinkSync(testDbPath);
  }
}
