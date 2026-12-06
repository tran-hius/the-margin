import { Router } from 'express';
import { createAdminRouter } from '../routers/admin.routes.js';
import { createAuthRouter } from '../routers/auth.routes.js';
import { createCategoryRouter } from '../routers/category.routes.js';
import { createCommentRouter } from '../routers/comment.routes.js';
import { createPostRouter } from '../routers/post.routes.js';
import { createSettingsRouter } from '../routers/settings.routes.js';
import { createSyndicationRouter } from '../routers/syndication.routes.js';
import { createTagRouter } from '../routers/tag.routes.js';
import { createUploadRouter } from '../routers/upload.routes.js';

export function createApiRouter(): Router {
  const router = Router();

  router.use('/auth', createAuthRouter());
  router.use('/posts', createPostRouter());
  router.use('/comments', createCommentRouter());
  router.use('/admin', createAdminRouter());
  router.use('/categories', createCategoryRouter());
  router.use('/tags', createTagRouter());
  router.use('/uploads', createUploadRouter());
  router.use('/settings', createSettingsRouter());
  router.use('/feed', createSyndicationRouter());

  return router;
}
