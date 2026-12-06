import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { OgController } from '../controllers/OgController.js';
import { CategoryRepository } from '../repositories/CategoryRepository.js';
import { PostRepository } from '../repositories/PostRepository.js';
import { SettingsRepository } from '../repositories/SettingsRepository.js';
import { TagRepository } from '../repositories/TagRepository.js';
import { OgImageService } from '../services/OgImageService.js';
import { PostService } from '../services/PostService.js';
import { SettingsService } from '../services/SettingsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/** Rendering is CPU heavy on cache misses: keep a tight per-IP budget. */
const ogRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many image requests, please try again later.',
  },
});

export function createOgRouter(): Router {
  const router = Router();
  const postService = new PostService(
    new PostRepository(),
    new CategoryRepository(),
    new TagRepository(),
  );
  const settingsService = new SettingsService(new SettingsRepository());
  const controller = new OgController(
    new OgImageService(postService, settingsService),
  );

  router.get('/:file', ogRateLimiter, asyncHandler(controller.getImage));

  return router;
}
