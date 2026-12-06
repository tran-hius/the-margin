import { Router } from 'express';
import { CommentController } from '../controllers/CommentController.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { CommentRepository } from '../repositories/CommentRepository.js';
import { PostRepository } from '../repositories/PostRepository.js';
import { AuditLogService } from '../services/AuditLogService.js';
import { CommentService } from '../services/CommentService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  adminCommentQuerySchema,
  adminReplyCommentSchema,
  bulkModerateCommentsSchema,
  commentIdParamSchema,
  updateCommentStatusSchema,
} from '../validators/comment.validator.js';

export function createCommentRouter(): Router {
  const router = Router();
  const commentRepository = new CommentRepository();
  const postRepository = new PostRepository();
  const auditLogService = new AuditLogService();
  const commentService = new CommentService(
    commentRepository,
    postRepository,
    auditLogService,
  );
  const commentController = new CommentController(commentService);

  // Admin Comment Moderation Endpoints
  router.get(
    '/',
    authenticate,
    authorize('ADMIN'),
    validateRequest(adminCommentQuerySchema),
    asyncHandler(commentController.getAllCommentsForAdmin),
  );

  router.post(
    '/bulk',
    authenticate,
    authorize('ADMIN'),
    validateRequest(bulkModerateCommentsSchema),
    asyncHandler(commentController.bulkModerate),
  );

  router.patch(
    '/:id/status',
    authenticate,
    authorize('ADMIN'),
    validateRequest(updateCommentStatusSchema),
    asyncHandler(commentController.updateCommentStatus),
  );

  router.post(
    '/:id/reply',
    authenticate,
    authorize('ADMIN'),
    validateRequest(adminReplyCommentSchema),
    asyncHandler(commentController.replyAsAdmin),
  );

  router.delete(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest(commentIdParamSchema),
    asyncHandler(commentController.deleteComment),
  );

  return router;
}
