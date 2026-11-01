import { Router } from 'express';
import { CategoryController } from '../controllers/CategoryController.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { CategoryRepository } from '../repositories/CategoryRepository.js';
import { CategoryService } from '../services/CategoryService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  categoryIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
} from '../validators/category.validator.js';

export function createCategoryRouter(): Router {
  const router = Router();
  const categoryRepository = new CategoryRepository();
  const categoryService = new CategoryService(categoryRepository);
  const categoryController = new CategoryController(categoryService);

  // Public Endpoints
  router.get('/', asyncHandler(categoryController.getCategories));

  router.get(
    '/:id',
    validateRequest(categoryIdParamSchema),
    asyncHandler(categoryController.getCategoryById),
  );

  // Admin Protected Endpoints
  router.post(
    '/',
    authenticate,
    authorize('ADMIN'),
    validateRequest(createCategorySchema),
    asyncHandler(categoryController.createCategory),
  );

  router.patch(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest(updateCategorySchema),
    asyncHandler(categoryController.updateCategory),
  );

  router.delete(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest(categoryIdParamSchema),
    asyncHandler(categoryController.deleteCategory),
  );

  return router;
}
