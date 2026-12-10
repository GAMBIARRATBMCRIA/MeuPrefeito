import { Request, Response } from 'express';
import { listCategories } from './categories.service';

export async function listCategoriesHandler(_req: Request, res: Response) {
  const categories = await listCategories();
  res.json(categories);
}
