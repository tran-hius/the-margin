import { Router } from 'express';
import { z } from 'zod';
import { SecurityController } from '../controllers/SecurityController.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const codeBodySchema = z.object({
  body: z.object({
    code: z.string().trim().min(6).max(20),
  }),
});

const familyIdParamSchema = z.object({
  params: z.object({
    familyId: z.string().trim().min(4).max(128),
  }),
});

export function createSecurityRouter(): Router {
  const router = Router();
  const controller = new SecurityController();

  router.use(authenticate, authorize('ADMIN'));

  router.get('/2fa/status', asyncHandler(controller.get2faStatus));
  router.post('/2fa/setup', asyncHandler(controller.setup2fa));
  router.post(
    '/2fa/enable',
    validateRequest(codeBodySchema),
    asyncHandler(controller.enable2fa),
  );
  router.post(
    '/2fa/disable',
    validateRequest(codeBodySchema),
    asyncHandler(controller.disable2fa),
  );

  router.get('/sessions', asyncHandler(controller.listSessions));
  router.delete(
    '/sessions/:familyId',
    validateRequest(familyIdParamSchema),
    asyncHandler(controller.revokeSession),
  );
  router.delete('/sessions', asyncHandler(controller.revokeAllSessions));

  return router;
}
