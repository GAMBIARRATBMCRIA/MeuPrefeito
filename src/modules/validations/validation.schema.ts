import { z } from 'zod';

export const createValidationSchema = z.object({
  decision: z.enum(['RESOLVIDO', 'AINDA_EXISTE']),
  justification: z.string().optional(),
}).refine(
  (d) => d.decision !== 'AINDA_EXISTE' || (d.justification && d.justification.length > 0),
  { message: 'Justificativa é obrigatória quando decision é AINDA_EXISTE.', path: ['justification'] }
);

export type CreateValidationInput = z.infer<typeof createValidationSchema>;
