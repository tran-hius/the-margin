import { Router } from 'express';
import { z } from 'zod';
import { NewsletterController } from '../controllers/NewsletterController.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const subscribeSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Please provide a valid email address'),
    locale: z.string().trim().max(16).optional(),
  }),
});

const tokenParamSchema = z.object({
  params: z.object({
    token: z.string().trim().min(16).max(128),
  }),
});

const subscriberIdParamSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});

const subscriberQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    status: z.enum(['PENDING', 'ACTIVE', 'UNSUBSCRIBED']).optional(),
    search: z.string().trim().optional(),
  }),
});

const sendCampaignSchema = z.object({
  body: z.object({
    postId: z.coerce.number().int().positive(),
    subject: z.string().trim().min(1).max(255).optional(),
    previewText: z.string().trim().max(500).optional(),
  }),
});

export function createNewsletterRouter(): Router {
  const router = Router();
  const controller = new NewsletterController();

  // Public Double Opt-in endpoints
  router.post(
    '/subscribe',
    validateRequest(subscribeSchema),
    asyncHandler(controller.subscribe),
  );
  router.get(
    '/confirm/:token',
    validateRequest(tokenParamSchema),
    asyncHandler(controller.confirm),
  );
  router.get(
    '/unsubscribe/:token',
    validateRequest(tokenParamSchema),
    asyncHandler(controller.unsubscribe),
  );

  // Admin management endpoints
  router.get(
    '/subscribers',
    authenticate,
    authorize('ADMIN'),
    validateRequest(subscriberQuerySchema),
    asyncHandler(controller.listSubscribers),
  );
  router.get(
    '/subscribers/export',
    authenticate,
    authorize('ADMIN'),
    asyncHandler(controller.exportSubscribers),
  );
  router.delete(
    '/subscribers/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest(subscriberIdParamSchema),
    asyncHandler(controller.deleteSubscriber),
  );
  router.get(
    '/campaigns',
    authenticate,
    authorize('ADMIN'),
    asyncHandler(controller.listCampaigns),
  );
  router.post(
    '/campaigns/send',
    authenticate,
    authorize('ADMIN'),
    validateRequest(sendCampaignSchema),
    asyncHandler(controller.sendPostCampaign),
  );

  return router;
}
