import { Request, Response } from 'express';
import { z } from 'zod';
import { SearchService } from '../services/SearchService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { AppError } from '../utils/AppError.js';

const searchQuerySchema = z.object({
  q: z.string().trim().max(200).default(''),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export class SearchController {
  private readonly searchService: SearchService;

  constructor(searchService: SearchService) {
    this.searchService = searchService;
  }

  public search = async (req: Request, res: Response): Promise<void> => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw AppError.badRequest('Invalid search query', parsed.error.issues);
    }
    const { q, page, limit } = parsed.data;
    const result = await this.searchService.search(q, page, limit);
    res.setHeader('Cache-Control', 'public, max-age=30');
    ApiResponse.success(
      res,
      { query: result.query, terms: result.terms, items: result.items },
      'Search results retrieved successfully',
      200,
      { pagination: result.pagination },
    );
  };
}
