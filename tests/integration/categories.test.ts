import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/lib/prisma';

beforeEach(async () => {
  await prisma.occurrenceHistory.deleteMany();
  await prisma.occurrenceConfirmation.deleteMany();
  await prisma.resolutionValidation.deleteMany();
  await prisma.resolution.deleteMany();
  await prisma.occurrence.deleteMany();
  await prisma.category.deleteMany();

  await prisma.category.createMany({
    data: Array.from({ length: 6 }, (_, i) => ({ name: `Categoria ${i}`, slug: `categoria-${i}` })),
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('GET /api/v1/categories', () => {
  it('sem token → 200 com as categorias', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(6);
  });
});
