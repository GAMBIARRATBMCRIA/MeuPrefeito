import { prisma } from '../../lib/prisma';

export async function myOccurrences(userId: string) {
  const occurrences = await prisma.occurrence.findMany({
    where: { reporterId: userId },
    include: { category: true, _count: { select: { confirmations: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return occurrences.map(({ _count, ...o }) => ({ ...o, confirmationCount: _count.confirmations }));
}

export async function myConfirmations(userId: string) {
  const confirmations = await prisma.occurrenceConfirmation.findMany({
    where: { userId },
    include: { occurrence: { include: { category: true, _count: { select: { confirmations: true } } } } },
    orderBy: { createdAt: 'desc' },
  });
  return confirmations.map(({ occurrence: { _count, ...o }, ...c }) => ({
    ...c,
    occurrence: { ...o, confirmationCount: _count.confirmations },
  }));
}
