import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { SearchController } from '../controllers/SearchController.js';
import { SearchService } from '../services/SearchService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const searchRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many search requests, please slow down.',
  },
});

export function createSearchRouter(): Router {
  const router = Router();
  const controller = new SearchController(new SearchService());

  router.get('/', searchRateLimiter, asyncHandler(controller.search));

  return router;
}
