import { prisma } from '../../lib/prisma';
import { AppError } from '../../shared/errors/AppError';

export async function confirm(occurrenceId: string, userId: string) {
  const occurrence = await prisma.occurrence.findUnique({ where: { id: occurrenceId } });
  if (!occurrence) throw new AppError('Ocorrência não encontrada.', 404, 'NOT_FOUND');
  if (occurrence.reporterId === userId) {
    throw new AppError('Autor não pode confirmar a própria ocorrência.', 400, 'SELF_CONFIRMATION');
  }

  try {
    await prisma.occurrenceConfirmation.create({ data: { occurrenceId, userId } });
  } catch {
    throw new AppError('Você já confirmou esta ocorrência.', 409, 'ALREADY_CONFIRMED');
  }

  const confirmationCount = await prisma.occurrenceConfirmation.count({ where: { occurrenceId } });
  return { message: 'Ocorrência confirmada.', confirmationCount };
}

export async function remove(occurrenceId: string, userId: string) {
  await prisma.occurrenceConfirmation.deleteMany({ where: { occurrenceId, userId } });
  const confirmationCount = await prisma.occurrenceConfirmation.count({ where: { occurrenceId } });
  return { message: 'Confirmação removida.', confirmationCount };
}

export async function list(occurrenceId: string, currentUserId?: string) {
  const [count, confirmations] = await Promise.all([
    prisma.occurrenceConfirmation.count({ where: { occurrenceId } }),
    prisma.occurrenceConfirmation.findMany({
      where: { occurrenceId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const confirmedByMe = currentUserId
    ? confirmations.some((c) => c.userId === currentUserId)
    : false;

  return {
    count,
    confirmedByMe,
    users: confirmations.map((c) => c.user),
  };
}
