import { Router } from 'express';
import { UploadController } from '../controllers/UploadController.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { uploadSingleImage } from '../middlewares/upload.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { MediaRepository } from '../repositories/MediaRepository.js';
import { CloudinaryService } from '../services/CloudinaryService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createMediaUrlSchema,
  deleteUploadedImageSchema,
} from '../validators/upload.validator.js';

export function createUploadRouter(): Router {
  const router = Router();
  const cloudinaryService = new CloudinaryService();
  const mediaRepository = new MediaRepository();
  const uploadController = new UploadController(
    cloudinaryService,
    mediaRepository,
  );

  // Public / Admin GET list of media assets
  router.get('/', asyncHandler(uploadController.getMediaAssets));

  router.post(
    '/',
    authenticate,
    authorize('ADMIN'),
    validateRequest(createMediaUrlSchema),
    asyncHandler(uploadController.createMediaAssetFromUrl),
  );

  router.post(
    '/image',
    authenticate,
    authorize('ADMIN'),
    uploadSingleImage('image'),
    asyncHandler(uploadController.uploadImage),
  );

  router.delete(
    '/image',
    authenticate,
    authorize('ADMIN'),
    validateRequest(deleteUploadedImageSchema),
    asyncHandler(uploadController.deleteImage),
  );

  return router;
}
