import { Router } from 'express';
import { AnalyticsController } from '../controllers/AnalyticsController.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { AnalyticsRepository } from '../repositories/AnalyticsRepository.js';
import { PostRepository } from '../repositories/PostRepository.js';
import { AnalyticsService } from '../services/AnalyticsService.js';
import { AuditLogService } from '../services/AuditLogService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  analyticsQuerySchema,
  auditLogsQuerySchema,
} from '../validators/analytics.validator.js';

export function createAdminRouter(): Router {
  const router = Router();
  const analyticsRepository = new AnalyticsRepository();
  const postRepository = new PostRepository();
  const analyticsService = new AnalyticsService(
    analyticsRepository,
    postRepository,
  );
  const auditLogService = new AuditLogService();
  const analyticsController = new AnalyticsController(
    analyticsService,
    auditLogService,
  );

  router.get(
    '/analytics',
    authenticate,
    authorize('ADMIN'),
    validateRequest(analyticsQuerySchema),
    asyncHandler(analyticsController.getDashboardAnalytics),
  );

  router.get(
    '/audit-logs',
    authenticate,
    authorize('ADMIN'),
    validateRequest(auditLogsQuerySchema),
    asyncHandler(analyticsController.getAuditLogs),
  );

  return router;
}
