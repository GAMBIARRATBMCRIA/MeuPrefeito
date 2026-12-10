import { prisma } from '../../lib/prisma';

export async function myOccurrences(userId: string) {
  return prisma.occurrence.findMany({
    where: { reporterId: userId },
    include: { category: true },
    orderBy: { createdAt: 'desc' },
  });
}

export async function myConfirmations(userId: string) {
  return prisma.occurrenceConfirmation.findMany({
    where: { userId },
    include: { occurrence: { include: { category: true } } },
    orderBy: { createdAt: 'desc' },
  });
}
