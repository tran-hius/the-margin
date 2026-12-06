import { Router } from 'express';
import { AnalyticsController } from '../controllers/AnalyticsController.js';
import { CommentController } from '../controllers/CommentController.js';
import { PostController } from '../controllers/PostController.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { uploadSingleImage } from '../middlewares/upload.middleware.js';
import { validateRequest } from '../middlewares/validation.middleware.js';
import { AnalyticsRepository } from '../repositories/AnalyticsRepository.js';
import { CategoryRepository } from '../repositories/CategoryRepository.js';
import { CommentRepository } from '../repositories/CommentRepository.js';
import { PostRepository } from '../repositories/PostRepository.js';
import { TagRepository } from '../repositories/TagRepository.js';
import { AnalyticsService } from '../services/AnalyticsService.js';
import { AuditLogService } from '../services/AuditLogService.js';
import { CloudinaryService } from '../services/CloudinaryService.js';
import { CommentService } from '../services/CommentService.js';
import { PostService } from '../services/PostService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { recordPostViewSchema } from '../validators/analytics.validator.js';
import {
  createCommentSchema,
  postCommentsParamSchema,
} from '../validators/comment.validator.js';
import {
  createPostRevisionSchema,
  createPostSchema,
  postIdParamSchema,
  postQuerySchema,
  postSlugParamSchema,
  previewTokenParamSchema,
  updatePostSchema,
} from '../validators/post.validator.js';

export function createPostRouter(): Router {
  const router = Router();
  const postRepository = new PostRepository();
  const categoryRepository = new CategoryRepository();
  const tagRepository = new TagRepository();
  const commentRepository = new CommentRepository();
  const analyticsRepository = new AnalyticsRepository();
  const auditLogService = new AuditLogService();
  const cloudinaryService = new CloudinaryService();
  const postService = new PostService(
    postRepository,
    categoryRepository,
    tagRepository,
    cloudinaryService,
  );
  const postController = new PostController(postService, auditLogService);
  const commentService = new CommentService(
    commentRepository,
    postRepository,
    auditLogService,
  );
  const commentController = new CommentController(commentService);
  const analyticsService = new AnalyticsService(
    analyticsRepository,
    postRepository,
  );
  const analyticsController = new AnalyticsController(
    analyticsService,
    auditLogService,
  );

  // Public Reader Endpoints (Published posts only)
  router.get(
    '/',
    validateRequest(postQuerySchema),
    asyncHandler(postController.getPublishedPosts),
  );

  router.get(
    '/slug/:slug',
    validateRequest(postSlugParamSchema),
    asyncHandler(postController.getPublishedPostBySlug),
  );

  router.get(
    '/preview/:token',
    validateRequest(previewTokenParamSchema),
    asyncHandler(postController.getPostByPreviewToken),
  );

  // Public Post Engagement Endpoints (Views & Comments)
  router.post(
    '/:slug/view',
    validateRequest(recordPostViewSchema),
    asyncHandler(analyticsController.recordPostView),
  );

  router.get(
    '/:id/comments',
    validateRequest(postCommentsParamSchema),
    asyncHandler(commentController.getPostComments),
  );

  router.post(
    '/:id/comments',
    validateRequest(createCommentSchema),
    asyncHandler(commentController.submitPostComment),
  );

  // Admin Management Endpoints
  router.get(
    '/admin/all',
    authenticate,
    authorize('ADMIN'),
    validateRequest(postQuerySchema),
    asyncHandler(postController.getAllPostsForAdmin),
  );

  router.get(
    '/:id/revisions',
    authenticate,
    authorize('ADMIN'),
    validateRequest(postIdParamSchema),
    asyncHandler(postController.getPostRevisions),
  );

  router.post(
    '/:id/revisions',
    authenticate,
    authorize('ADMIN'),
    validateRequest(createPostRevisionSchema),
    asyncHandler(postController.createPostRevision),
  );

  router.post(
    '/:id/preview-token',
    authenticate,
    authorize('ADMIN'),
    validateRequest(postIdParamSchema),
    asyncHandler(postController.createPreviewToken),
  );

  router.get(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest(postIdParamSchema),
    asyncHandler(postController.getPostByIdForAdmin),
  );

  router.post(
    '/',
    authenticate,
    authorize('ADMIN'),
    uploadSingleImage('coverImageFile'),
    validateRequest(createPostSchema),
    asyncHandler(postController.createPost),
  );

  router.patch(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    uploadSingleImage('coverImageFile'),
    validateRequest(updatePostSchema),
    asyncHandler(postController.updatePost),
  );

  router.patch(
    '/:id/publish',
    authenticate,
    authorize('ADMIN'),
    validateRequest(postIdParamSchema),
    asyncHandler(postController.publishPost),
  );

  router.patch(
    '/:id/unpublish',
    authenticate,
    authorize('ADMIN'),
    validateRequest(postIdParamSchema),
    asyncHandler(postController.unpublishPost),
  );

  router.delete(
    '/:id',
    authenticate,
    authorize('ADMIN'),
    validateRequest(postIdParamSchema),
    asyncHandler(postController.deletePost),
  );

  return router;
}
