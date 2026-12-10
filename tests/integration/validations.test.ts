import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { OccurrenceStatus } from '../../src/generated/prisma/enums';

let adminToken: string;
let citizen1Token: string;
let citizen2Token: string;
let occurrenceId: string;

beforeEach(async () => {
  await prisma.occurrenceHistory.deleteMany();
  await prisma.occurrenceConfirmation.deleteMany();
  await prisma.resolutionValidation.deleteMany();
  await prisma.resolution.deleteMany();
  await prisma.occurrence.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // Create admin user directly in DB
  const bcryptjs = await import('bcryptjs');
  const adminUser = await prisma.user.create({
    data: { name: 'Admin', email: 'admin@test.com', passwordHash: bcryptjs.hashSync('Admin@123', 10), role: 'ADMIN' },
  });

  const adminLogin = await request(app).post('/api/v1/auth/login').send({ email: 'admin@test.com', password: 'Admin@123' });
  adminToken = adminLogin.body.token;

  const c1 = await request(app).post('/api/v1/auth/register').send({ name: 'Citizen1', email: 'c1@test.com', password: 'Password1' });
  citizen1Token = c1.body.token;

  const c2 = await request(app).post('/api/v1/auth/register').send({ name: 'Citizen2', email: 'c2@test.com', password: 'Password1' });
  citizen2Token = c2.body.token;

  const cat = await prisma.category.create({ data: { name: 'Roads', slug: 'roads' } });

  const occ = await request(app).post('/api/v1/occurrences').set('Authorization', `Bearer ${citizen1Token}`).send({
    title: 'Buraco na Av. Teste',
    description: 'Buraco grande perigoso para veículos.',
    categoryId: cat.id,
    neighborhood: 'Centro',
  });
  occurrenceId = occ.body.id;

  void adminUser;
});

afterAll(async () => {
  await prisma.$disconnect();
});

async function advanceToExecucao() {
  await request(app).patch(`/api/v1/admin/occurrences/${occurrenceId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'EM_ANALISE', description: 'Em análise.' });
  await request(app).patch(`/api/v1/admin/occurrences/${occurrenceId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'EM_EXECUCAO', description: 'Em execução.' });
}

describe('Fluxo completo de validação → VALIDADA', () => {
  it('2 votos RESOLVIDO independentes → status VALIDADA', async () => {
    await advanceToExecucao();

    // Register resolution → AGUARDANDO_VALIDACAO
    const resRes = await request(app).post(`/api/v1/admin/occurrences/${occurrenceId}/resolution`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Reparo executado.' });
    expect(resRes.status).toBe(201);

    // citizen1 is reporter — should get 400
    const vote1 = await request(app).post(`/api/v1/occurrences/${occurrenceId}/validations`)
      .set('Authorization', `Bearer ${citizen1Token}`)
      .send({ decision: 'RESOLVIDO' });
    expect(vote1.status).toBe(400);

    // citizen2 votes RESOLVIDO (1st independent vote)
    const vote2 = await request(app).post(`/api/v1/occurrences/${occurrenceId}/validations`)
      .set('Authorization', `Bearer ${citizen2Token}`)
      .send({ decision: 'RESOLVIDO' });
    expect(vote2.status).toBe(201);
    expect(vote2.body.occurrenceStatus).toBe('AGUARDANDO_VALIDACAO');

    // create a 3rd citizen and vote RESOLVIDO (2nd independent vote → threshold reached)
    await prisma.user.create({
      data: { name: 'Citizen3', email: 'c3@test.com', passwordHash: 'x', role: 'CITIZEN' },
    });
    const c3Login = await request(app).post('/api/v1/auth/register').send({ name: 'Citizen3b', email: 'c3b@test.com', password: 'Password1' });
    const vote3 = await request(app).post(`/api/v1/occurrences/${occurrenceId}/validations`)
      .set('Authorization', `Bearer ${c3Login.body.token}`)
      .send({ decision: 'RESOLVIDO' });
    expect(vote3.status).toBe(201);
    expect(vote3.body.occurrenceStatus).toBe('VALIDADA');

    // Confirm via GET
    const occ = await request(app).get(`/api/v1/occurrences/${occurrenceId}`);
    expect(occ.body.status).toBe('VALIDADA');
  });
});

describe('Fluxo de contestação → CONTESTADA', () => {
  it('1 voto AINDA_EXISTE → status CONTESTADA imediatamente', async () => {
    await advanceToExecucao();

    await request(app).post(`/api/v1/admin/occurrences/${occurrenceId}/resolution`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Reparo executado.' });

    const vote = await request(app).post(`/api/v1/occurrences/${occurrenceId}/validations`)
      .set('Authorization', `Bearer ${citizen2Token}`)
      .send({ decision: 'AINDA_EXISTE', justification: 'Ainda está lá, confirmei pessoalmente.' });

    expect(vote.status).toBe(201);
    expect(vote.body.occurrenceStatus).toBe('CONTESTADA');

    const occ = await request(app).get(`/api/v1/occurrences/${occurrenceId}`);
    expect(occ.body.status).toBe('CONTESTADA');
    expect(occ.body.contestation.justification).toBe('Ainda está lá, confirmei pessoalmente.');
    expect(occ.body.contestation.user.name).toBe('Citizen2');
  });

  it('AINDA_EXISTE sem justification → 422', async () => {
    await advanceToExecucao();
    await request(app).post(`/api/v1/admin/occurrences/${occurrenceId}/resolution`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Reparo executado.' });

    const vote = await request(app).post(`/api/v1/occurrences/${occurrenceId}/validations`)
      .set('Authorization', `Bearer ${citizen2Token}`)
      .send({ decision: 'AINDA_EXISTE' });
    expect(vote.status).toBe(422);
  });
});

describe('Leitura com token opcional', () => {
  it('votedByMe reflete o usuário do token', async () => {
    await advanceToExecucao();
    await request(app).post(`/api/v1/admin/occurrences/${occurrenceId}/resolution`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ description: 'Reparo executado.' });
    await request(app).post(`/api/v1/occurrences/${occurrenceId}/validations`)
      .set('Authorization', `Bearer ${citizen2Token}`)
      .send({ decision: 'RESOLVIDO' });

    const withToken = await request(app).get(`/api/v1/occurrences/${occurrenceId}/validations`)
      .set('Authorization', `Bearer ${citizen2Token}`);
    expect(withToken.status).toBe(200);
    expect(withToken.body.votedByMe).toBe(true);

    const anon = await request(app).get(`/api/v1/occurrences/${occurrenceId}/validations`);
    expect(anon.status).toBe(200);
    expect(anon.body.votedByMe).toBe(false);

    const badToken = await request(app).get(`/api/v1/occurrences/${occurrenceId}/validations`)
      .set('Authorization', 'Bearer invalido');
    expect(badToken.status).toBe(200);
    expect(badToken.body.votedByMe).toBe(false);
  });

  it('confirmedByMe reflete o usuário do token', async () => {
    const conf = await request(app).post(`/api/v1/occurrences/${occurrenceId}/confirmations`)
      .set('Authorization', `Bearer ${citizen2Token}`);
    expect(conf.status).toBe(201);

    const withToken = await request(app).get(`/api/v1/occurrences/${occurrenceId}/confirmations`)
      .set('Authorization', `Bearer ${citizen2Token}`);
    expect(withToken.body.confirmedByMe).toBe(true);

    const anon = await request(app).get(`/api/v1/occurrences/${occurrenceId}/confirmations`);
    expect(anon.body.confirmedByMe).toBe(false);
  });
});

describe('Admin transições', () => {
  it('transição inválida EM_ANALISE → VALIDADA → 422', async () => {
    await request(app).patch(`/api/v1/admin/occurrences/${occurrenceId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'EM_ANALISE', description: 'Em análise.' });

    const res = await request(app).patch(`/api/v1/admin/occurrences/${occurrenceId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'VALIDADA', description: 'Pulando etapas.' });

    expect(res.status).toBe(422);
  });

  it('token CITIZEN bloqueado no admin → 403', async () => {
    const res = await request(app).get('/api/v1/admin/dashboard').set('Authorization', `Bearer ${citizen1Token}`);
    expect(res.status).toBe(403);
  });
});
