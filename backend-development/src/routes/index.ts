import { Router } from 'express';
import { createAdminRouter } from '../routers/admin.routes.js';
import { createAuthRouter } from '../routers/auth.routes.js';
import { createCategoryRouter } from '../routers/category.routes.js';
import { createCommentRouter } from '../routers/comment.routes.js';
import { createDocsRouter } from '../routers/docs.routes.js';
import { createNewsletterRouter } from '../routers/newsletter.routes.js';
import { createPostRouter } from '../routers/post.routes.js';
import { createSecurityRouter } from '../routers/security.routes.js';
import { createSettingsRouter } from '../routers/settings.routes.js';
import { createSyndicationRouter } from '../routers/syndication.routes.js';
import { createTagRouter } from '../routers/tag.routes.js';
import { createUploadRouter } from '../routers/upload.routes.js';
import { createDiscoveryRouter } from '../routers/discovery.routes.js';
import { createOgRouter } from '../routers/og.routes.js';
import { createReactionRouter } from '../routers/reaction.routes.js';
import { createSearchRouter } from '../routers/search.routes.js';
import { createSeoRouter } from '../routers/seo.routes.js';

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
  router.use('/newsletter', createNewsletterRouter());
  router.use('/security', createSecurityRouter());
  router.use('/docs', createDocsRouter());

  // Phase 2: Reader Experience 2.0 & SEO
  router.use('/search', createSearchRouter());
  router.use('/discover', createDiscoveryRouter());
  router.use('/seo', createSeoRouter());
  router.use('/og', createOgRouter());
  router.use('/reactions', createReactionRouter());

  return router;
}
