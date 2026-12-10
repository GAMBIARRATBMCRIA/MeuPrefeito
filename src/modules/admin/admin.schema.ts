import { z } from 'zod';

export const updateStatusSchema = z.object({
  status: z.enum(['RECEBIDA', 'EM_ANALISE', 'EM_EXECUCAO', 'AGUARDANDO_VALIDACAO', 'VALIDADA', 'CONTESTADA']),
  description: z.string().min(1),
});

export const createResolutionSchema = z.object({
  description: z.string().min(1),
  evidenceImageUrl: z.string().regex(/^\/uploads\/[\w.-]+$/).or(z.string().url()).optional(),
});

export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
export type CreateResolutionInput = z.infer<typeof createResolutionSchema>;
