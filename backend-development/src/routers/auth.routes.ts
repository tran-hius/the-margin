import { Router } from 'express';
import { AuthController } from '../controllers/AuthController.js';
import {
  authenticate,
  authorize,
  verifyCsrfForCookieAuth,
} from '../middlewares/auth.middleware.js';
import { authRateLimiter } from '../middlewares/rate-limit.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { AdminRepository } from '../repositories/AdminRepository.js';
import { AuthService } from '../services/AuthService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  loginSchema,
  refreshTokenSchema,
  updateCredentialsSchema,
} from '../validators/auth.validator.js';

export function createAuthRouter(): Router {
  const router = Router();
  const adminRepository = new AdminRepository();
  const authService = new AuthService(adminRepository);
  const authController = new AuthController(authService);

  router.post(
    '/login',
    authRateLimiter,
    validateRequest(loginSchema),
    asyncHandler(authController.login),
  );

  router.post(
    '/refresh',
    authRateLimiter,
    verifyCsrfForCookieAuth,
    validateRequest(refreshTokenSchema),
    asyncHandler(authController.refresh),
  );

  router.post(
    '/logout',
    verifyCsrfForCookieAuth,
    asyncHandler(authController.logout),
  );

  router.get(
    '/me',
    authenticate,
    authorize('ADMIN'),
    asyncHandler(authController.getProfile),
  );

  router.patch(
    '/credentials',
    authenticate,
    authorize('ADMIN'),
    validateRequest(updateCredentialsSchema),
    asyncHandler(authController.updateCredentials),
  );

  return router;
}
