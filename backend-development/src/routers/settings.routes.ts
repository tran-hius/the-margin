import { Router } from 'express';
import { SettingsController } from '../controllers/SettingsController.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { SettingsRepository } from '../repositories/SettingsRepository.js';
import { SettingsService } from '../services/SettingsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { updateSettingsSchema } from '../validators/settings.validator.js';

export function createSettingsRouter(): Router {
  const router = Router();
  const settingsRepository = new SettingsRepository();
  const settingsService = new SettingsService(settingsRepository);
  const settingsController = new SettingsController(settingsService);

  // Public Endpoint
  router.get('/', asyncHandler(settingsController.getSettings));

  // Admin Protected Endpoints
  router.put(
    '/',
    authenticate,
    authorize('ADMIN'),
    validateRequest(updateSettingsSchema),
    asyncHandler(settingsController.updateSettings),
  );

  router.patch(
    '/',
    authenticate,
    authorize('ADMIN'),
    validateRequest(updateSettingsSchema),
    asyncHandler(settingsController.updateSettings),
  );

  router.post(
    '/reset',
    authenticate,
    authorize('ADMIN'),
    asyncHandler(settingsController.resetSettings),
  );

  return router;
}
