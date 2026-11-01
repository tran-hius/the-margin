import { appConfig } from '../config/app.config.js';
import { logger } from '../utils/Logger.js';
import { RedisClient } from './RedisClient.js';

export class RedisCache {
  private readonly redisClient: RedisClient;

  constructor(redisClient: RedisClient = RedisClient.getInstance()) {
    this.redisClient = redisClient;
  }

  public async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.redisClient.getClient().get(key);
      if (!raw) {
        return null;
      }
      return JSON.parse(raw) as T;
    } catch (error) {
      logger.warn({ err: error, key }, 'RedisCache.get failed');
      return null;
    }
  }

  public async set<T>(
    key: string,
    value: T,
    ttlSeconds: number,
  ): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      await this.redisClient.getClient().set(key, serialized, 'EX', ttlSeconds);
    } catch (error) {
      logger.warn({ err: error, key }, 'RedisCache.set failed');
    }
  }

  public async del(key: string): Promise<void> {
    try {
      await this.redisClient.getClient().del(key);
    } catch (error) {
      logger.warn({ err: error, key }, 'RedisCache.del failed');
    }
  }

  public async delByPrefix(prefix: string): Promise<void> {
    try {
      const client = this.redisClient.getClient();
      let cursor = '0';
      do {
        const [nextCursor, keys] = await client.scan(
          cursor,
          'MATCH',
          `${prefix}*`,
          'COUNT',
          100,
        );
        cursor = nextCursor;
        if (keys.length > 0) {
          await client.del(...keys);
        }
      } while (cursor !== '0');
    } catch (error) {
      logger.warn({ err: error, prefix }, 'RedisCache.delByPrefix failed');
    }
  }

  // --- Specific Domain Cache Helpers ---

  public buildPublicPostsKey(queryHash: string): string {
    return `cache:posts:public:${queryHash}`;
  }

  public buildPostSlugKey(slug: string): string {
    return `cache:posts:slug:${slug}`;
  }

  public getCategoriesKey(): string {
    return 'cache:categories:all';
  }

  public getTagsKey(): string {
    return 'cache:tags:all';
  }

  public getSettingsKey(): string {
    return 'cache:settings:global';
  }

  public async invalidateSettingsCache(): Promise<void> {
    await this.del(this.getSettingsKey());
  }

  public async invalidatePostsCache(slug?: string): Promise<void> {
    await this.delByPrefix('cache:posts:public:');
    if (slug) {
      await this.del(this.buildPostSlugKey(slug));
    } else {
      await this.delByPrefix('cache:posts:slug:');
    }
  }

  public async invalidateCategoriesCache(): Promise<void> {
    await this.del(this.getCategoriesKey());
    await this.delByPrefix('cache:posts:public:');
    await this.delByPrefix('cache:posts:slug:');
  }

  public async invalidateTagsCache(): Promise<void> {
    await this.del(this.getTagsKey());
    await this.delByPrefix('cache:posts:public:');
    await this.delByPrefix('cache:posts:slug:');
  }

  public get ttl() {
    return appConfig.cacheTtl;
  }
}
