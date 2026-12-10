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
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

const validUser = { name: 'Test User', email: 'test@example.com', password: 'Password1' };

describe('POST /api/v1/auth/register', () => {
  it('register novo usuário → 201 com token', async () => {
    const res = await request(app).post('/api/v1/auth/register').send(validUser);
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toMatchObject({ email: validUser.email, role: 'CITIZEN' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('email duplicado → 409', async () => {
    await request(app).post('/api/v1/auth/register').send(validUser);
    const res = await request(app).post('/api/v1/auth/register').send(validUser);
    expect(res.status).toBe(409);
  });

  it('senha fraca → 422', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ ...validUser, password: '12345678' });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/v1/auth/login', () => {
  it('login correto → 200', async () => {
    await request(app).post('/api/v1/auth/register').send(validUser);
    const res = await request(app).post('/api/v1/auth/login').send({ email: validUser.email, password: validUser.password });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
  });

  it('senha errada → 401', async () => {
    await request(app).post('/api/v1/auth/register').send(validUser);
    const res = await request(app).post('/api/v1/auth/login').send({ email: validUser.email, password: 'WrongPass1' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/v1/auth/me', () => {
  it('sem token → 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('com token válido → 200 sem passwordHash', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send(validUser);
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('passwordHash');
  });
});
