import { Router } from 'express';
import { TagController } from '../controllers/TagController.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { TagRepository } from '../repositories/TagRepository.js';
import { TagService } from '../services/TagService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createTagSchema,
  tagIdParamSchema,
  updateTagSchema,
} from '../validators/tag.validator.js';

export function createTagRouter(): Router {
  const router = Router();
  const tagRepository = new TagRepository();
  const tagService = new TagService(tagRepository);
  const tagController = new TagController(tagService);

  // Public Endpoints
  router.get('/', asyncHandler(tagController.getTags));

  // Admin Protected Endpoints
  router.post(
    '/',
    authenticate,
    authorize('ADMIN'),
    validateRequest(createTagSchema),
    asyncHandler(tagController.createTag),
  );

  router.patch(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest(updateTagSchema),
    asyncHandler(tagController.updateTag),
  );

  router.delete(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest(tagIdParamSchema),
    asyncHandler(tagController.deleteTag),
  );

  return router;
}
