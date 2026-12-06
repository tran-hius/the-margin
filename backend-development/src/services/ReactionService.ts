import { createHash } from 'node:crypto';
import { env } from '../config/env.js';
import { RedisClient } from '../redis/RedisClient.js';
import {
  REACTION_TYPES,
  ReactionCounts,
  ReactionRepository,
  ReactionType,
} from '../repositories/ReactionRepository.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/Logger.js';

export interface ReactionState {
  counts: ReactionCounts;
  reacted: Record<ReactionType, boolean>;
}

/** One reaction of each type per visitor (hashed IP) per post, for 30 days. */
const DEDUPE_TTL_SECONDS = 30 * 24 * 60 * 60;

export class ReactionService {
  constructor(
    private readonly repository: ReactionRepository = new ReactionRepository(),
    private readonly redisClient: RedisClient = RedisClient.getInstance(),
  ) {}

  private visitorHash(ip: string): string {
    return createHash('sha256')
      .update(`${env.jwt.accessSecret}:reactions:${ip}`)
      .digest('hex')
      .slice(0, 32);
  }

  private dedupeKey(postId: number, reaction: ReactionType, visitor: string) {
    return `reactions:${postId}:${reaction}:${visitor}`;
  }

  private async requirePostId(slug: string): Promise<number> {
    const postId = await this.repository.findPublishedPostId(slug);
    if (!postId) throw AppError.notFound('Post not found');
    return postId;
  }

  private async reactedFlags(
    postId: number,
    visitor: string,
  ): Promise<Record<ReactionType, boolean>> {
    const flags: Record<ReactionType, boolean> = {
      CLAP: false,
      INSIGHTFUL: false,
    };
    try {
      const values = await this.redisClient
        .getClient()
        .mget(...REACTION_TYPES.map((r) => this.dedupeKey(postId, r, visitor)));
      REACTION_TYPES.forEach((reaction, index) => {
        flags[reaction] = values[index] !== null;
      });
    } catch (error) {
      logger.warn({ err: error }, 'Failed to read reaction flags');
    }
    return flags;
  }

  public async getState(slug: string, ip: string): Promise<ReactionState> {
    const postId = await this.requirePostId(slug);
    const visitor = this.visitorHash(ip);
    const [counts, reacted] = await Promise.all([
      this.repository.getCounts(postId),
      this.reactedFlags(postId, visitor),
    ]);
    return { counts, reacted };
  }

  public async react(
    slug: string,
    reaction: ReactionType,
    ip: string,
  ): Promise<ReactionState> {
    const postId = await this.requirePostId(slug);
    const visitor = this.visitorHash(ip);
    const firstTime = await this.redisClient
      .getClient()
      .set(
        this.dedupeKey(postId, reaction, visitor),
        '1',
        'EX',
        DEDUPE_TTL_SECONDS,
        'NX',
      );
    if (firstTime === 'OK') {
      await this.repository.increment(postId, reaction);
    }
    return this.getState(slug, ip);
  }
}
