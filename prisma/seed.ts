import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import bcryptjs from 'bcryptjs';
import * as path from 'path';
import { pathToFileURL } from 'url';

const rawUrl = process.env['DATABASE_URL'] ?? 'file:./dev.db';
// Convert relative file: URL to absolute so libsql can find it
const dbUrl = rawUrl.startsWith('file:./') || rawUrl.startsWith('file:../') || rawUrl === 'file:dev.db'
  ? pathToFileURL(path.resolve(process.cwd(), rawUrl.replace(/^file:/, ''))).href
  : rawUrl;

const adapter = new PrismaLibSql({ url: dbUrl });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Categories
  const categories = await Promise.all([
    prisma.category.upsert({ where: { slug: 'buracos-e-vias' }, update: {}, create: { name: 'Buracos e vias', slug: 'buracos-e-vias', description: 'Problemas em vias públicas e pavimentação' } }),
    prisma.category.upsert({ where: { slug: 'iluminacao-publica' }, update: {}, create: { name: 'Iluminação pública', slug: 'iluminacao-publica', description: null } }),
    prisma.category.upsert({ where: { slug: 'limpeza-urbana' }, update: {}, create: { name: 'Limpeza urbana', slug: 'limpeza-urbana', description: null } }),
    prisma.category.upsert({ where: { slug: 'calcadas-e-acessibilidade' }, update: {}, create: { name: 'Calçadas e acessibilidade', slug: 'calcadas-e-acessibilidade', description: null } }),
    prisma.category.upsert({ where: { slug: 'drenagem-urbana' }, update: {}, create: { name: 'Drenagem urbana', slug: 'drenagem-urbana', description: null } }),
    prisma.category.upsert({ where: { slug: 'espacos-publicos' }, update: {}, create: { name: 'Espaços públicos', slug: 'espacos-publicos', description: null } }),
  ]);

  const [catBuracos, catIluminacao, catLimpeza, catCalcadas] = categories;

  // Users
  const adminPw = bcryptjs.hashSync('Admin@123', 10);
  const citizenPw = bcryptjs.hashSync('Citizen@123', 10);

  const admin = await prisma.user.upsert({ where: { email: 'admin@resolveai.dev' }, update: {}, create: { name: 'Admin ResolveAI', email: 'admin@resolveai.dev', passwordHash: adminPw, role: 'ADMIN' } });
  const maria = await prisma.user.upsert({ where: { email: 'maria@resolveai.dev' }, update: {}, create: { name: 'Maria Silva', email: 'maria@resolveai.dev', passwordHash: citizenPw } });
  const joao = await prisma.user.upsert({ where: { email: 'joao@resolveai.dev' }, update: {}, create: { name: 'João Costa', email: 'joao@resolveai.dev', passwordHash: citizenPw } });
  const ana = await prisma.user.upsert({ where: { email: 'ana@resolveai.dev' }, update: {}, create: { name: 'Ana Ferreira', email: 'ana@resolveai.dev', passwordHash: citizenPw } });
  const pedro = await prisma.user.upsert({ where: { email: 'pedro@resolveai.dev' }, update: {}, create: { name: 'Pedro Souza', email: 'pedro@resolveai.dev', passwordHash: citizenPw } });

  // Occurrences
  const occ1 = await prisma.occurrence.upsert({ where: { id: 'seed-occ-1' }, update: {}, create: { id: 'seed-occ-1', title: 'Buraco na Rua das Flores', description: 'Buraco de aproximadamente 50cm na faixa de pedestres. Risco para veículos e pedestres.', categoryId: catBuracos.id, neighborhood: 'Centro', latitude: -23.5505, longitude: -46.6333, address: 'Rua das Flores, 100', status: 'RECEBIDA', reporterId: maria.id } });
  const occ2 = await prisma.occurrence.upsert({ where: { id: 'seed-occ-2' }, update: {}, create: { id: 'seed-occ-2', title: 'Lâmpada apagada na Av. Central', description: 'Poste sem iluminação há mais de 2 semanas. Trecho escuro à noite.', categoryId: catIluminacao.id, neighborhood: 'Vila Nova', address: 'Av. Central, 500', status: 'EM_ANALISE', reporterId: joao.id } });
  const occ3 = await prisma.occurrence.upsert({ where: { id: 'seed-occ-3' }, update: {}, create: { id: 'seed-occ-3', title: 'Lixo acumulado no Parque Municipal', description: 'Acúmulo de lixo próximo à entrada do parque há 1 semana.', categoryId: catLimpeza.id, neighborhood: 'Jardim Europa', address: 'Parque Municipal, entrada principal', status: 'EM_EXECUCAO', reporterId: ana.id } });
  const occ4 = await prisma.occurrence.upsert({ where: { id: 'seed-occ-4' }, update: {}, create: { id: 'seed-occ-4', title: 'Calçada quebrada na Rua do Comércio', description: 'Calçada danificada com risco de queda para pedestres e cadeirantes.', categoryId: catCalcadas.id, neighborhood: 'Centro', address: 'Rua do Comércio, 200', status: 'AGUARDANDO_VALIDACAO', reporterId: pedro.id } });
  const occ5 = await prisma.occurrence.upsert({ where: { id: 'seed-occ-5' }, update: {}, create: { id: 'seed-occ-5', title: 'Buraco tampado mas abriu novamente', description: 'O buraco foi tampado mas voltou a aparecer após chuvas.', categoryId: catBuracos.id, neighborhood: 'Centro', address: 'Rua das Flores, 150', status: 'CONTESTADA', reporterId: maria.id } });
  const occ6 = await prisma.occurrence.upsert({ where: { id: 'seed-occ-6' }, update: {}, create: { id: 'seed-occ-6', title: 'Poste sem luz corrigido', description: 'Poste na esquina da Av. Brasil sem iluminação.', categoryId: catIluminacao.id, neighborhood: 'Vila Nova', address: 'Av. Brasil, esquina com Rua 7', status: 'VALIDADA', reporterId: joao.id } });

  // History
  const historySeeds = [
    { id: `seed-hist-${occ1.id}-r`, occurrenceId: occ1.id, previousStatus: null, newStatus: 'RECEBIDA' as const, description: 'Ocorrência registrada.', changedById: occ1.reporterId },
    { id: `seed-hist-${occ2.id}-r`, occurrenceId: occ2.id, previousStatus: null, newStatus: 'RECEBIDA' as const, description: 'Ocorrência registrada.', changedById: occ2.reporterId },
    { id: `seed-hist-${occ3.id}-r`, occurrenceId: occ3.id, previousStatus: null, newStatus: 'RECEBIDA' as const, description: 'Ocorrência registrada.', changedById: occ3.reporterId },
    { id: `seed-hist-${occ4.id}-r`, occurrenceId: occ4.id, previousStatus: null, newStatus: 'RECEBIDA' as const, description: 'Ocorrência registrada.', changedById: occ4.reporterId },
    { id: `seed-hist-${occ5.id}-r`, occurrenceId: occ5.id, previousStatus: null, newStatus: 'RECEBIDA' as const, description: 'Ocorrência registrada.', changedById: occ5.reporterId },
    { id: `seed-hist-${occ6.id}-r`, occurrenceId: occ6.id, previousStatus: null, newStatus: 'RECEBIDA' as const, description: 'Ocorrência registrada.', changedById: occ6.reporterId },
    { id: 'seed-hist-occ2-a', occurrenceId: occ2.id, previousStatus: 'RECEBIDA' as const, newStatus: 'EM_ANALISE' as const, description: 'Registro verificado.', changedById: admin.id },
    { id: 'seed-hist-occ3-a', occurrenceId: occ3.id, previousStatus: 'RECEBIDA' as const, newStatus: 'EM_ANALISE' as const, description: 'Em análise.', changedById: admin.id },
    { id: 'seed-hist-occ3-e', occurrenceId: occ3.id, previousStatus: 'EM_ANALISE' as const, newStatus: 'EM_EXECUCAO' as const, description: 'Equipe acionada.', changedById: admin.id },
    { id: 'seed-hist-occ4-a', occurrenceId: occ4.id, previousStatus: 'RECEBIDA' as const, newStatus: 'EM_ANALISE' as const, description: 'Em análise.', changedById: admin.id },
    { id: 'seed-hist-occ4-e', occurrenceId: occ4.id, previousStatus: 'EM_ANALISE' as const, newStatus: 'EM_EXECUCAO' as const, description: 'Equipe de calçadas acionada.', changedById: admin.id },
    { id: 'seed-hist-occ4-av', occurrenceId: occ4.id, previousStatus: 'EM_EXECUCAO' as const, newStatus: 'AGUARDANDO_VALIDACAO' as const, description: 'Calçada reparada. Aguardando validação.', changedById: admin.id },
    { id: 'seed-hist-occ5-a', occurrenceId: occ5.id, previousStatus: 'RECEBIDA' as const, newStatus: 'EM_ANALISE' as const, description: 'Em análise.', changedById: admin.id },
    { id: 'seed-hist-occ5-e', occurrenceId: occ5.id, previousStatus: 'EM_ANALISE' as const, newStatus: 'EM_EXECUCAO' as const, description: 'Equipe acionada.', changedById: admin.id },
    { id: 'seed-hist-occ5-av', occurrenceId: occ5.id, previousStatus: 'EM_EXECUCAO' as const, newStatus: 'AGUARDANDO_VALIDACAO' as const, description: 'Buraco tampado.', changedById: admin.id },
    { id: 'seed-hist-occ5-c', occurrenceId: occ5.id, previousStatus: 'AGUARDANDO_VALIDACAO' as const, newStatus: 'CONTESTADA' as const, description: 'Contestada por cidadão.', changedById: ana.id },
    { id: 'seed-hist-occ6-a', occurrenceId: occ6.id, previousStatus: 'RECEBIDA' as const, newStatus: 'EM_ANALISE' as const, description: 'Em análise.', changedById: admin.id },
    { id: 'seed-hist-occ6-e', occurrenceId: occ6.id, previousStatus: 'EM_ANALISE' as const, newStatus: 'EM_EXECUCAO' as const, description: 'Equipe acionada.', changedById: admin.id },
    { id: 'seed-hist-occ6-av', occurrenceId: occ6.id, previousStatus: 'EM_EXECUCAO' as const, newStatus: 'AGUARDANDO_VALIDACAO' as const, description: 'Poste reparado.', changedById: admin.id },
    { id: 'seed-hist-occ6-v', occurrenceId: occ6.id, previousStatus: 'AGUARDANDO_VALIDACAO' as const, newStatus: 'VALIDADA' as const, description: 'Validado pela comunidade.', changedById: admin.id },
  ];

  for (const h of historySeeds) {
    await prisma.occurrenceHistory.upsert({ where: { id: h.id }, update: {}, create: h });
  }

  // Confirmations
  await prisma.occurrenceConfirmation.upsert({ where: { occurrenceId_userId: { occurrenceId: occ2.id, userId: maria.id } }, update: {}, create: { occurrenceId: occ2.id, userId: maria.id } });
  await prisma.occurrenceConfirmation.upsert({ where: { occurrenceId_userId: { occurrenceId: occ2.id, userId: ana.id } }, update: {}, create: { occurrenceId: occ2.id, userId: ana.id } });
  await prisma.occurrenceConfirmation.upsert({ where: { occurrenceId_userId: { occurrenceId: occ2.id, userId: pedro.id } }, update: {}, create: { occurrenceId: occ2.id, userId: pedro.id } });
  await prisma.occurrenceConfirmation.upsert({ where: { occurrenceId_userId: { occurrenceId: occ3.id, userId: joao.id } }, update: {}, create: { occurrenceId: occ3.id, userId: joao.id } });
  await prisma.occurrenceConfirmation.upsert({ where: { occurrenceId_userId: { occurrenceId: occ3.id, userId: pedro.id } }, update: {}, create: { occurrenceId: occ3.id, userId: pedro.id } });

  // Resolutions
  const res4 = await prisma.resolution.upsert({ where: { id: 'seed-res-4' }, update: {}, create: { id: 'seed-res-4', occurrenceId: occ4.id, description: 'Calçada reparada com concreto novo.', adminId: admin.id } });
  const res5 = await prisma.resolution.upsert({ where: { id: 'seed-res-5' }, update: {}, create: { id: 'seed-res-5', occurrenceId: occ5.id, description: 'Buraco tampado com asfalto frio.', adminId: admin.id } });
  const res6 = await prisma.resolution.upsert({ where: { id: 'seed-res-6' }, update: {}, create: { id: 'seed-res-6', occurrenceId: occ6.id, description: 'Poste de iluminação substituído.', adminId: admin.id } });

  // ResolutionValidations
  await prisma.resolutionValidation.upsert({ where: { resolutionId_userId: { resolutionId: res5.id, userId: ana.id } }, update: {}, create: { resolutionId: res5.id, userId: ana.id, decision: 'AINDA_EXISTE', justification: 'Passei no local hoje e o buraco está aberto novamente após a chuva de ontem.' } });
  await prisma.resolutionValidation.upsert({ where: { resolutionId_userId: { resolutionId: res6.id, userId: maria.id } }, update: {}, create: { resolutionId: res6.id, userId: maria.id, decision: 'RESOLVIDO' } });
  await prisma.resolutionValidation.upsert({ where: { resolutionId_userId: { resolutionId: res6.id, userId: pedro.id } }, update: {}, create: { resolutionId: res6.id, userId: pedro.id, decision: 'RESOLVIDO' } });

  console.log('Seed concluído.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
