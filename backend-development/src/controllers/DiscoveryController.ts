import { Request, Response } from 'express';
import { DiscoveryService } from '../services/DiscoveryService.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class DiscoveryController {
  private readonly discoveryService: DiscoveryService;

  constructor(discoveryService: DiscoveryService) {
    this.discoveryService = discoveryService;
  }

  public getArchive = async (_req: Request, res: Response): Promise<void> => {
    const posts = await this.discoveryService.getArchive();
    ApiResponse.success(res, posts, 'Archive retrieved successfully');
  };

  public listSeries = async (_req: Request, res: Response): Promise<void> => {
    const series = await this.discoveryService.listSeries();
    ApiResponse.success(res, series, 'Series retrieved successfully');
  };

  public getSeries = async (req: Request, res: Response): Promise<void> => {
    const series = await this.discoveryService.getSeriesBySlug(
      String(req.params.slug ?? ''),
    );
    ApiResponse.success(res, series, 'Series retrieved successfully');
  };
}
