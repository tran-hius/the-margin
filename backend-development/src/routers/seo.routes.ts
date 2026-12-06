import { Router } from 'express';
import { SeoController } from '../controllers/SeoController.js';
import { CategoryRepository } from '../repositories/CategoryRepository.js';
import { PostRepository } from '../repositories/PostRepository.js';
import { SeoRepository } from '../repositories/SeoRepository.js';
import { SettingsRepository } from '../repositories/SettingsRepository.js';
import { TagRepository } from '../repositories/TagRepository.js';
import { PostService } from '../services/PostService.js';
import { SeoService } from '../services/SeoService.js';
import { SettingsService } from '../services/SettingsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createSeoController(): SeoController {
  const postService = new PostService(
    new PostRepository(),
    new CategoryRepository(),
    new TagRepository(),
  );
  const settingsService = new SettingsService(new SettingsRepository());
  const seoRepository = new SeoRepository();
  return new SeoController(
    new SeoService(postService, settingsService, seoRepository),
    seoRepository,
  );
}

/** Mounted at /api/v1/seo. */
export function createSeoRouter(): Router {
  const router = Router();
  const controller = createSeoController();

  router.get('/render', asyncHandler(controller.render));

  return router;
}
