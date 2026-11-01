import path from 'node:path';
import { NextFunction, Request, Response } from 'express';
import multer, { FileFilterCallback, MulterError } from 'multer';
import { appConfig } from '../config/app.config.js';
import { AppError } from '../utils/AppError.js';

const imageFileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback,
): void => {
  const allowedMimes: readonly string[] = appConfig.upload.allowedMimeTypes;
  const allowedExts: readonly string[] = appConfig.upload.allowedExtensions;
  const ext = path.extname(file.originalname).toLowerCase();

  if (!allowedMimes.includes(file.mimetype)) {
    cb(
      AppError.badRequest(
        `Unsupported image MIME type: ${file.mimetype}. Allowed types: ${allowedMimes.join(', ')}`,
      ),
    );
    return;
  }

  if (!allowedExts.includes(ext)) {
    cb(
      AppError.badRequest(
        `Unsupported file extension: ${ext}. Allowed extensions: ${allowedExts.join(', ')}`,
      ),
    );
    return;
  }

  cb(null, true);
};

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: appConfig.upload.maxFileSizeBytes,
    files: 1,
  },
  fileFilter: imageFileFilter,
});

export const uploadSingleImage = (fieldName = 'image') => {
  const middleware = uploader.single(fieldName);

  return (req: Request, res: Response, next: NextFunction): void => {
    middleware(req, res, (err: unknown) => {
      if (!err) {
        next();
        return;
      }

      if (err instanceof MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          next(
            AppError.badRequest(
              `Image file exceeds maximum allowed size of ${appConfig.upload.maxFileSizeBytes / (1024 * 1024)}MB`,
            ),
          );
          return;
        }
        next(AppError.badRequest(err.message));
        return;
      }

      next(err);
    });
  };
};
