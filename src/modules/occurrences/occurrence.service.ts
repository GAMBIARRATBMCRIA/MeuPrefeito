import { prisma } from '../../lib/prisma';
import { AppError } from '../../shared/errors/AppError';
import type { CreateOccurrenceInput, ListOccurrenceInput } from './occurrence.schema';
import { OccurrenceStatus } from '../../generated/prisma/enums';

export async function create(data: CreateOccurrenceInput, reporterId: string) {
  const category = await prisma.category.findUnique({ where: { id: data.categoryId } });
  if (!category) throw new AppError('Categoria não encontrada.', 404, 'NOT_FOUND');

  const occurrence = await prisma.occurrence.create({
    data: { ...data, reporterId },
  });

  await prisma.occurrenceHistory.create({
    data: {
      occurrenceId: occurrence.id,
      previousStatus: null,
      newStatus: OccurrenceStatus.RECEBIDA,
      description: 'Ocorrência registrada.',
      changedById: reporterId,
    },
  });

  return occurrence;
}

export async function list({ category, status, neighborhood, search, page, limit }: ListOccurrenceInput) {
  const where: Record<string, unknown> = {};

  if (category) {
    where['category'] = { slug: category };
  }
  if (status) {
    where['status'] = status;
  }
  if (neighborhood) {
    where['neighborhood'] = { contains: neighborhood };
  }
  if (search) {
    where['OR'] = [
      { title: { contains: search } },
      { description: { contains: search } },
      { neighborhood: { contains: search } },
    ];
  }

  const skip = (page - 1) * limit;
  const [data, total] = await Promise.all([
    prisma.occurrence.findMany({
      where,
      include: {
        category: true,
        reporter: { select: { id: true, name: true } },
        _count: { select: { confirmations: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.occurrence.count({ where }),
  ]);

  return {
    data: data.map(({ _count, ...o }) => ({ ...o, confirmationCount: _count.confirmations })),
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
}

export async function findById(id: string) {
  const occurrence = await prisma.occurrence.findUnique({
    where: { id },
    include: {
      category: true,
      reporter: { select: { id: true, name: true, email: true, role: true } },
      _count: { select: { confirmations: true } },
      resolutions: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        include: {
          validations: {
            where: { decision: 'AINDA_EXISTE' },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { justification: true, createdAt: true, user: { select: { id: true, name: true } } },
          },
        },
      },
    },
  });
  if (!occurrence) throw new AppError('Ocorrência não encontrada.', 404, 'NOT_FOUND');

  const { resolutions, _count, ...rest } = occurrence;
  const latest = resolutions[0];
  let resolution = null;
  let contestation = null;
  if (latest) {
    const { validations, ...res } = latest;
    resolution = res;
    contestation = validations[0] ?? null;
  }
  return {
    ...rest,
    confirmationCount: _count.confirmations,
    resolution,
    contestation,
  };
}

export async function findForMap({ category, status }: { category?: string; status?: string }) {
  const where: Record<string, unknown> = {};
  if (category) where['category'] = { slug: category };
  if (status) where['status'] = status;

  return prisma.occurrence.findMany({
    where,
    select: { id: true, title: true, status: true, latitude: true, longitude: true, neighborhood: true, category: { select: { slug: true } } },
  });
}

export async function getHistory(occurrenceId: string) {
  const occurrence = await prisma.occurrence.findUnique({ where: { id: occurrenceId } });
  if (!occurrence) throw new AppError('Ocorrência não encontrada.', 404, 'NOT_FOUND');

  return prisma.occurrenceHistory.findMany({
    where: { occurrenceId },
    include: { changedBy: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: 'asc' },
  });
}
