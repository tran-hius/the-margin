import { Redis } from 'ioredis';
import { env } from '../config/env.js';
import { logger } from '../utils/Logger.js';

export class RedisClient {
  private static instance: RedisClient | null = null;
  private readonly client: Redis;

  private constructor() {
    this.client = new Redis({
      host: env.redis.host,
      port: env.redis.port,
      password: env.redis.password,
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      retryStrategy: (times: number) => {
        if (times > 5) {
          return null;
        }
        return Math.min(times * 200, 2000);
      },
    });

    this.client.on('error', (err: Error) => {
      logger.error({ err }, 'Redis client error');
    });
  }

  public static getInstance(): RedisClient {
    if (!RedisClient.instance) {
      RedisClient.instance = new RedisClient();
    }
    return RedisClient.instance;
  }

  public getClient(): Redis {
    return this.client;
  }

  public async verifyConnection(): Promise<boolean> {
    try {
      if (this.client.status === 'wait') {
        await this.client.connect();
      }
      const pong = await this.client.ping();
      const ok = pong === 'PONG';
      if (ok) {
        logger.info('Redis connection verified successfully');
      }
      return ok;
    } catch (error) {
      logger.error({ err: error }, 'Redis connection check failed');
      return false;
    }
  }

  public async disconnect(): Promise<void> {
    if (this.client.status !== 'end' && this.client.status !== 'wait') {
      await this.client.quit();
      logger.info('Redis client disconnected');
    }
  }
}
