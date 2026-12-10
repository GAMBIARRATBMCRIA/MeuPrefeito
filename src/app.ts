import express from 'express';
import cors from 'cors';
import path from 'path';
import { errorHandler } from './middlewares/errorHandler';
import { AppError } from './shared/errors/AppError';
import authRoutes from './modules/auth/auth.routes';
import categoriesRoutes from './modules/categories/categories.routes';
import occurrenceRoutes from './modules/occurrences/occurrence.routes';
import adminRoutes from './modules/admin/admin.routes';
import uploadRoutes from './modules/uploads/upload.routes';
import userRoutes from './modules/users/user.routes';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/categories', categoriesRoutes);
app.use('/api/v1/occurrences', occurrenceRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/uploads', uploadRoutes);
app.use('/api/v1/users', userRoutes);

app.use((_req, _res, next) => {
  next(new AppError('Rota não encontrada.', 404, 'NOT_FOUND'));
});

app.use(errorHandler);

export default app;
