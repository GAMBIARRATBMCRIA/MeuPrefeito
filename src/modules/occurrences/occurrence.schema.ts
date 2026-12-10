import { z } from 'zod';

export const createOccurrenceSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(2000),
  categoryId: z.string().min(1),
  imageUrl: z.string().regex(/^\/uploads\/[\w.-]+$/).or(z.string().url()).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  address: z.string().optional(),
  neighborhood: z.string().optional(),
});

export const listOccurrenceSchema = z.object({
  category: z.string().optional(),
  status: z.string().optional(),
  neighborhood: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateOccurrenceInput = z.infer<typeof createOccurrenceSchema>;
export type ListOccurrenceInput = z.infer<typeof listOccurrenceSchema>;
