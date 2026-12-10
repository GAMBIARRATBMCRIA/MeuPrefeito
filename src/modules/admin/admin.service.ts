import { prisma } from '../../lib/prisma';
import { AppError } from '../../shared/errors/AppError';
import { OccurrenceStatus } from '../../generated/prisma/enums';
import { list } from '../occurrences/occurrence.service';
import type { ListOccurrenceInput } from '../occurrences/occurrence.schema';
import type { UpdateStatusInput, CreateResolutionInput } from './admin.schema';

const VALID_TRANSITIONS: Partial<Record<OccurrenceStatus, OccurrenceStatus[]>> = {
  [OccurrenceStatus.RECEBIDA]: [OccurrenceStatus.EM_ANALISE],
  [OccurrenceStatus.EM_ANALISE]: [OccurrenceStatus.EM_EXECUCAO],
  [OccurrenceStatus.CONTESTADA]: [OccurrenceStatus.EM_ANALISE, OccurrenceStatus.EM_EXECUCAO],
};

export async function updateStatus(occurrenceId: string, { status, description }: UpdateStatusInput, adminId: string) {
  const occurrence = await prisma.occurrence.findUnique({ where: { id: occurrenceId } });
  if (!occurrence) throw new AppError('Ocorrência não encontrada.', 404, 'NOT_FOUND');

  const allowed = VALID_TRANSITIONS[occurrence.status] ?? [];
  if (!allowed.includes(status as OccurrenceStatus)) {
    throw new AppError(`Transição de ${occurrence.status} para ${status} não é permitida.`, 422, 'INVALID_TRANSITION');
  }

  await prisma.occurrenceHistory.create({
    data: { occurrenceId, previousStatus: occurrence.status, newStatus: status as OccurrenceStatus, description, changedById: adminId },
  });

  return prisma.occurrence.update({ where: { id: occurrenceId }, data: { status: status as OccurrenceStatus } });
}

export async function registerResolution(occurrenceId: string, data: CreateResolutionInput, adminId: string) {
  const occurrence = await prisma.occurrence.findUnique({ where: { id: occurrenceId } });
  if (!occurrence) throw new AppError('Ocorrência não encontrada.', 404, 'NOT_FOUND');
  if (occurrence.status !== OccurrenceStatus.EM_EXECUCAO) {
    throw new AppError('Ocorrência deve estar em EM_EXECUCAO para registrar resolução.', 400, 'INVALID_STATUS');
  }

  const resolution = await prisma.resolution.create({ data: { occurrenceId, ...data, adminId } });

  await prisma.occurrenceHistory.create({
    data: {
      occurrenceId,
      previousStatus: OccurrenceStatus.EM_EXECUCAO,
      newStatus: OccurrenceStatus.AGUARDANDO_VALIDACAO,
      description: 'Resolução registrada. Aguardando validação.',
      changedById: adminId,
    },
  });

  await prisma.occurrence.update({ where: { id: occurrenceId }, data: { status: OccurrenceStatus.AGUARDANDO_VALIDACAO } });

  return { resolutionId: resolution.id, occurrenceStatus: OccurrenceStatus.AGUARDANDO_VALIDACAO };
}

export async function listContested() {
  const occurrences = await prisma.occurrence.findMany({
    where: { status: OccurrenceStatus.CONTESTADA },
    include: {
      category: true,
      reporter: { select: { id: true, name: true } },
      resolutions: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: {
          validations: {
            where: { decision: 'AINDA_EXISTE' },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { justification: true, userId: true, createdAt: true },
          },
        },
      },
    },
  });

  return occurrences.map((o) => {
    const latestValidation = o.resolutions[0]?.validations[0] ?? null;
    return { ...o, lastContestJustification: latestValidation };
  });
}

export async function getDashboard() {
  const [byStatus, byCategory, total] = await Promise.all([
    prisma.occurrence.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.occurrence.groupBy({ by: ['categoryId'], _count: { _all: true } }),
    prisma.occurrence.count(),
  ]);

  const categories = await prisma.category.findMany({ select: { id: true, name: true, slug: true } });
  const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c]));

  return {
    total,
    byStatus: byStatus.map((s) => ({ status: s.status, count: s._count._all })),
    byCategory: byCategory.map((b) => ({ category: categoryMap[b.categoryId], count: b._count._all })),
  };
}

export { list as listOccurrences };
export type { ListOccurrenceInput };
