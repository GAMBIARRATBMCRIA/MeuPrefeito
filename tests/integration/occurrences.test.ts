import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/lib/prisma';

let token: string;
let categoryId: string;

beforeEach(async () => {
  await prisma.occurrenceHistory.deleteMany();
  await prisma.occurrenceConfirmation.deleteMany();
  await prisma.resolutionValidation.deleteMany();
  await prisma.resolution.deleteMany();
  await prisma.occurrence.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const reg = await request(app).post('/api/v1/auth/register').send({
    name: 'Citizen Test',
    email: 'citizen@test.com',
    password: 'Password1',
  });
  token = reg.body.token;

  const cat = await prisma.category.create({ data: { name: 'Test Category', slug: 'test-category' } });
  categoryId = cat.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

const occBody = () => ({
  title: 'Buraco na rua principal',
  description: 'Buraco grande na faixa de pedestres.',
  categoryId,
  neighborhood: 'Centro',
  address: 'Rua Principal, 100',
});

describe('POST /api/v1/occurrences', () => {
  it('sem token → 401', async () => {
    const res = await request(app).post('/api/v1/occurrences').send(occBody());
    expect(res.status).toBe(401);
  });

  it('com token + body válido → 201', async () => {
    const res = await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send(occBody());
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.neighborhood).toBe('Centro');
  });

  it('imageUrl relativo /uploads/... → 201', async () => {
    const res = await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send({ ...occBody(), imageUrl: '/uploads/abc.jpg' });
    expect(res.status).toBe(201);
    expect(res.body.imageUrl).toBe('/uploads/abc.jpg');
  });

  it('imageUrl inválido → 422', async () => {
    const res = await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send({ ...occBody(), imageUrl: 'abc' });
    expect(res.status).toBe(422);
  });

  it('categoryId inexistente → 404', async () => {
    const res = await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send({ ...occBody(), categoryId: 'nonexistent-id-00000000' });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/v1/occurrences', () => {
  it('lista paginada com neighborhood → 200', async () => {
    await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send(occBody());
    const res = await request(app).get('/api/v1/occurrences');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(res.body).toHaveProperty('pagination');
    expect(res.body.data[0]).toHaveProperty('neighborhood');
  });

  it('cada item traz confirmationCount numérico', async () => {
    await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send(occBody());
    const res = await request(app).get('/api/v1/occurrences');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    for (const o of res.body.data) expect(typeof o.confirmationCount).toBe('number');
  });

  it('filtro por neighborhood → retorna apenas ocorrências do bairro', async () => {
    await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send(occBody());
    await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send({ ...occBody(), neighborhood: 'Vila Nova' });

    const res = await request(app).get('/api/v1/occurrences?neighborhood=Centro');
    expect(res.status).toBe(200);
    expect(res.body.data.every((o: { neighborhood: string }) => o.neighborhood === 'Centro')).toBe(true);
  });

  it('filtro por search → retorna resultado relevante', async () => {
    await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send(occBody());
    const res = await request(app).get('/api/v1/occurrences?search=Buraco');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });
});

describe('GET /api/v1/occurrences/map', () => {
  it('retorna array com latitude/longitude', async () => {
    await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send({ ...occBody(), latitude: -23.5, longitude: -46.6 });
    const res = await request(app).get('/api/v1/occurrences/map');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0]).toMatchObject({ latitude: -23.5, longitude: -46.6, neighborhood: 'Centro' });
  });
});

describe('GET /api/v1/occurrences/:id/history', () => {
  it('retorna histórico com entrada RECEBIDA', async () => {
    const occ = await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${token}`).send(occBody());
    const res = await request(app).get(`/api/v1/occurrences/${occ.body.id}/history`);
    expect(res.status).toBe(200);
    expect(res.body[0].newStatus).toBe('RECEBIDA');
  });
});
