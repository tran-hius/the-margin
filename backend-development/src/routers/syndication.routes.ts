import { Router } from 'express';
import { SyndicationController } from '../controllers/SyndicationController.js';
import { CategoryRepository } from '../repositories/CategoryRepository.js';
import { PostRepository } from '../repositories/PostRepository.js';
import { SettingsRepository } from '../repositories/SettingsRepository.js';
import { TagRepository } from '../repositories/TagRepository.js';
import { PostService } from '../services/PostService.js';
import { SettingsService } from '../services/SettingsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createSyndicationRouter(): Router {
  const router = Router();
  const postService = new PostService(
    new PostRepository(),
    new CategoryRepository(),
    new TagRepository(),
  );
  const settingsService = new SettingsService(new SettingsRepository());
  const controller = new SyndicationController(postService, settingsService);

  router.get('/rss.xml', asyncHandler(controller.getRssFeed));
  router.get('/sitemap.xml', asyncHandler(controller.getSitemap));

  return router;
}
