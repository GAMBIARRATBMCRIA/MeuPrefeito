import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AppError } from '../../src/shared/errors/AppError';

// Mock prisma before importing the service
vi.mock('../../src/lib/prisma', () => ({
  prisma: {
    occurrence: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    resolution: {
      findFirst: vi.fn(),
    },
    resolutionValidation: {
      create: vi.fn(),
      count: vi.fn(),
      groupBy: vi.fn(),
      findUnique: vi.fn(),
    },
    occurrenceHistory: {
      create: vi.fn(),
    },
  },
}));

// Mock env
vi.mock('../../src/config/env', () => ({
  env: { VALIDATION_THRESHOLD: 2 },
}));

import { vote } from '../../src/modules/validations/validation.service';
import { prisma } from '../../src/lib/prisma';

const mockPrisma = prisma as unknown as {
  occurrence: { findUnique: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };
  resolution: { findFirst: ReturnType<typeof vi.fn> };
  resolutionValidation: { create: ReturnType<typeof vi.fn>; count: ReturnType<typeof vi.fn> };
  occurrenceHistory: { create: ReturnType<typeof vi.fn> };
};

const baseOccurrence = {
  id: 'occ-1',
  status: 'AGUARDANDO_VALIDACAO',
  reporterId: 'reporter-1',
};

const baseResolution = {
  id: 'res-1',
  occurrenceId: 'occ-1',
  adminId: 'admin-1',
};

beforeEach(() => {
  vi.clearAllMocks();
  mockPrisma.occurrence.findUnique.mockResolvedValue(baseOccurrence);
  mockPrisma.resolution.findFirst.mockResolvedValue(baseResolution);
  mockPrisma.resolutionValidation.create.mockResolvedValue({});
  mockPrisma.occurrenceHistory.create.mockResolvedValue({});
  mockPrisma.occurrence.update.mockResolvedValue({});
});

describe('validation.service.vote', () => {
  it('1 voto RESOLVIDO (threshold=2) → status permanece AGUARDANDO_VALIDACAO', async () => {
    mockPrisma.resolutionValidation.count.mockResolvedValue(1);

    const result = await vote('occ-1', 'citizen-1', { decision: 'RESOLVIDO' });

    expect(result.occurrenceStatus).toBe('AGUARDANDO_VALIDACAO');
    expect(mockPrisma.occurrence.update).not.toHaveBeenCalled();
  });

  it('2 votos RESOLVIDO independentes → status vira VALIDADA', async () => {
    mockPrisma.resolutionValidation.count.mockResolvedValue(2);

    const result = await vote('occ-1', 'citizen-2', { decision: 'RESOLVIDO' });

    expect(result.occurrenceStatus).toBe('VALIDADA');
    expect(mockPrisma.occurrence.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'VALIDADA' } })
    );
  });

  it('1 voto AINDA_EXISTE → status vira CONTESTADA imediatamente', async () => {
    const result = await vote('occ-1', 'citizen-1', { decision: 'AINDA_EXISTE', justification: 'Ainda existe.' });

    expect(result.occurrenceStatus).toBe('CONTESTADA');
    expect(mockPrisma.occurrence.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'CONTESTADA' } })
    );
    // should not check count for AINDA_EXISTE
    expect(mockPrisma.resolutionValidation.count).not.toHaveBeenCalled();
  });

  it('Autor tentando votar → lança AppError 400', async () => {
    await expect(vote('occ-1', 'reporter-1', { decision: 'RESOLVIDO' }))
      .rejects.toThrow(AppError);

    await expect(vote('occ-1', 'reporter-1', { decision: 'RESOLVIDO' }))
      .rejects.toMatchObject({ statusCode: 400 });
  });

  it('Voto duplicado → lança AppError 409', async () => {
    mockPrisma.resolutionValidation.create.mockRejectedValue(new Error('unique constraint'));

    await expect(vote('occ-1', 'citizen-1', { decision: 'RESOLVIDO' }))
      .rejects.toMatchObject({ statusCode: 409 });
  });

  it('Voto de adminId não conta para threshold → 2 votos (admin + cidadão) não triggeram VALIDADA', async () => {
    // count returns 1 (admin vote excluded from count, only 1 independent citizen)
    mockPrisma.resolutionValidation.count.mockResolvedValue(1);

    const result = await vote('occ-1', 'admin-1', { decision: 'RESOLVIDO' });

    // admin-1 is both admin and voter — count returns 1 (not enough for threshold 2)
    expect(result.occurrenceStatus).toBe('AGUARDANDO_VALIDACAO');
    expect(mockPrisma.occurrence.update).not.toHaveBeenCalled();
  });
});
