import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { ReactionController } from '../controllers/ReactionController.js';
import { ReactionService } from '../services/ReactionService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const reactionRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many reactions, please slow down.',
  },
});

export function createReactionRouter(): Router {
  const router = Router();
  const controller = new ReactionController(new ReactionService());

  router.get('/:slug', asyncHandler(controller.getState));
  router.post('/:slug', reactionRateLimiter, asyncHandler(controller.react));

  return router;
}
