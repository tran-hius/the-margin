import { RedisCache } from '../redis/RedisCache.js';
import { PostRepository } from '../repositories/PostRepository.js';
import { logger } from '../utils/Logger.js';

const SCHEDULER_INTERVAL_MS = 60_000;

export class SchedulerService {
  private readonly postRepository: PostRepository;
  private readonly cache: RedisCache;
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(
    postRepository: PostRepository = new PostRepository(),
    cache: RedisCache = new RedisCache(),
  ) {
    this.postRepository = postRepository;
    this.cache = cache;
  }

  public start(): void {
    if (this.timer) return;
    logger.info('Starting Scheduled Publishing background worker (every 60s)');
    void this.tick();
    this.timer = setInterval(() => {
      void this.tick();
    }, SCHEDULER_INTERVAL_MS);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public async tick(): Promise<number> {
    if (this.isRunning) return 0;
    this.isRunning = true;
    try {
      const publishedSlugs = await this.postRepository.publishDueScheduledPosts();
      if (publishedSlugs.length > 0) {
        for (const slug of publishedSlugs) {
          await this.cache.invalidatePostsCache(slug);
        }
        logger.info(
          { count: publishedSlugs.length, slugs: publishedSlugs },
          'Auto-published scheduled posts',
        );
      }
      return publishedSlugs.length;
    } catch (error) {
      logger.warn({ err: error }, 'Scheduled publishing tick failed');
      return 0;
    } finally {
      this.isRunning = false;
    }
  }
}
