import { Router } from 'express';
import { DiscoveryController } from '../controllers/DiscoveryController.js';
import { DiscoveryService } from '../services/DiscoveryService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createDiscoveryRouter(): Router {
  const router = Router();
  const controller = new DiscoveryController(new DiscoveryService());

  router.get('/archive', asyncHandler(controller.getArchive));
  router.get('/series', asyncHandler(controller.listSeries));
  router.get('/series/:slug', asyncHandler(controller.getSeries));

  return router;
}
