import { Request, Response, NextFunction } from 'express';
import multer, { MulterError } from 'multer';
import path from 'path';
import { randomUUID } from 'crypto';
import { env } from '../../config/env';
import { AppError } from '../../shared/errors/AppError';

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Tipo de arquivo não permitido. Use JPEG, PNG ou WebP.', 422, 'INVALID_FILE_TYPE') as unknown as null, false);
    }
  },
  limits: { fileSize: env.UPLOAD_MAX_SIZE_MB * 1024 * 1024 },
});

export const uploadMiddleware = upload.single('image');

export function uploadHandler(req: Request, res: Response, next: NextFunction) {
  uploadMiddleware(req, res, (err) => {
    if (err instanceof MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError(`Arquivo muito grande. Máximo ${env.UPLOAD_MAX_SIZE_MB}MB.`, 413, 'FILE_TOO_LARGE'));
      }
      return next(new AppError(err.message, 400, 'UPLOAD_ERROR'));
    }
    if (err) return next(err);

    if (!req.file) {
      return next(new AppError('Nenhum arquivo enviado.', 400, 'NO_FILE'));
    }

    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  });
}
