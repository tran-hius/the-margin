import { Request, Response } from 'express';
import { z } from 'zod';
import { REACTION_TYPES } from '../repositories/ReactionRepository.js';
import { ReactionService } from '../services/ReactionService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { AppError } from '../utils/AppError.js';

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .regex(/^[a-z0-9-]+$/i);
const reactBodySchema = z.object({ reaction: z.enum(REACTION_TYPES) });

export class ReactionController {
  constructor(private readonly reactionService: ReactionService) {}

  private parseSlug(req: Request): string {
    const parsed = slugSchema.safeParse(req.params.slug);
    if (!parsed.success) throw AppError.notFound('Post not found');
    return parsed.data;
  }

  public getState = async (req: Request, res: Response): Promise<void> => {
    const state = await this.reactionService.getState(
      this.parseSlug(req),
      req.ip ?? 'unknown',
    );
    res.setHeader('Cache-Control', 'no-store');
    ApiResponse.success(res, state, 'Reactions retrieved successfully');
  };

  public react = async (req: Request, res: Response): Promise<void> => {
    const slug = this.parseSlug(req);
    const body = reactBodySchema.safeParse(req.body);
    if (!body.success) {
      throw AppError.badRequest('Invalid reaction', body.error.issues);
    }
    const state = await this.reactionService.react(
      slug,
      body.data.reaction,
      req.ip ?? 'unknown',
    );
    ApiResponse.success(res, state, 'Reaction recorded');
  };
}
