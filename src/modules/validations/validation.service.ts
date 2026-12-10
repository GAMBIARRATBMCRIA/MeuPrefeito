import { prisma } from '../../lib/prisma';
import { AppError } from '../../shared/errors/AppError';
import { OccurrenceStatus, ValidationDecision } from '../../generated/prisma/enums';
import { env } from '../../config/env';
import type { CreateValidationInput } from './validation.schema';

export async function vote(occurrenceId: string, userId: string, data: CreateValidationInput) {
  const occurrence = await prisma.occurrence.findUnique({ where: { id: occurrenceId } });
  if (!occurrence) throw new AppError('Ocorrência não encontrada.', 404, 'NOT_FOUND');
  if (occurrence.status !== OccurrenceStatus.AGUARDANDO_VALIDACAO) {
    throw new AppError('Ocorrência não está aguardando validação.', 400, 'INVALID_STATUS');
  }
  if (occurrence.reporterId === userId) {
    throw new AppError('Autor não pode validar a própria ocorrência.', 400, 'SELF_VALIDATION');
  }

  const resolution = await prisma.resolution.findFirst({
    where: { occurrenceId },
    orderBy: { createdAt: 'desc' },
  });
  if (!resolution) throw new AppError('Resolução não encontrada.', 404, 'NOT_FOUND');

  try {
    await prisma.resolutionValidation.create({
      data: { resolutionId: resolution.id, userId, decision: data.decision as ValidationDecision, justification: data.justification },
    });
  } catch {
    throw new AppError('Você já votou nesta ocorrência.', 409, 'ALREADY_VOTED');
  }

  if (data.decision === 'AINDA_EXISTE') {
    await prisma.occurrenceHistory.create({
      data: { occurrenceId, previousStatus: OccurrenceStatus.AGUARDANDO_VALIDACAO, newStatus: OccurrenceStatus.CONTESTADA, description: 'Contestada por cidadão.', changedById: userId },
    });
    await prisma.occurrence.update({ where: { id: occurrenceId }, data: { status: OccurrenceStatus.CONTESTADA } });
    return { message: 'Ocorrência contestada.', occurrenceStatus: OccurrenceStatus.CONTESTADA };
  }

  // decision === RESOLVIDO — count independent votes (exclude reporter and admin)
  const resolvidoCount = await prisma.resolutionValidation.count({
    where: {
      resolutionId: resolution.id,
      decision: ValidationDecision.RESOLVIDO,
      userId: { notIn: [occurrence.reporterId, resolution.adminId] },
    },
  });

  if (resolvidoCount >= env.VALIDATION_THRESHOLD) {
    await prisma.occurrenceHistory.create({
      data: { occurrenceId, previousStatus: OccurrenceStatus.AGUARDANDO_VALIDACAO, newStatus: OccurrenceStatus.VALIDADA, description: 'Validada pela comunidade.', changedById: userId },
    });
    await prisma.occurrence.update({ where: { id: occurrenceId }, data: { status: OccurrenceStatus.VALIDADA } });
    return { message: 'Ocorrência validada.', occurrenceStatus: OccurrenceStatus.VALIDADA };
  }

  return { message: 'Voto registrado.', occurrenceStatus: OccurrenceStatus.AGUARDANDO_VALIDACAO };
}

export async function getVoteSummary(occurrenceId: string, currentUserId?: string) {
  const resolution = await prisma.resolution.findFirst({
    where: { occurrenceId },
    orderBy: { createdAt: 'desc' },
  });

  if (!resolution) return { resolutionId: null, totalVotes: 0, resolvidoCount: 0, aindaExisteCount: 0, threshold: env.VALIDATION_THRESHOLD, votedByMe: false, myDecision: null };

  const [validations, myVote] = await Promise.all([
    prisma.resolutionValidation.groupBy({ by: ['decision'], where: { resolutionId: resolution.id }, _count: true }),
    currentUserId
      ? prisma.resolutionValidation.findUnique({ where: { resolutionId_userId: { resolutionId: resolution.id, userId: currentUserId } } })
      : Promise.resolve(null),
  ]);

  const resolvidoCount = validations.find((v) => v.decision === 'RESOLVIDO')?._count ?? 0;
  const aindaExisteCount = validations.find((v) => v.decision === 'AINDA_EXISTE')?._count ?? 0;
  const totalVotes = resolvidoCount + aindaExisteCount;

  return {
    resolutionId: resolution.id,
    totalVotes,
    resolvidoCount,
    aindaExisteCount,
    threshold: env.VALIDATION_THRESHOLD,
    votedByMe: !!myVote,
    myDecision: myVote?.decision ?? null,
  };
}
