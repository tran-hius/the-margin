import crypto from 'node:crypto';
import {
  AnalyticsRange,
  IAnalyticsDashboardResponse,
  IDailyViewPoint,
  IRecordViewResult,
} from '../interfaces/analytics.interface.js';
import { RedisCache } from '../redis/RedisCache.js';
import { RedisClient } from '../redis/RedisClient.js';
import { IAnalyticsRepository } from '../repositories/interfaces/IAnalyticsRepository.js';
import { IPostRepository } from '../repositories/interfaces/IPostRepository.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/Logger.js';

const VIEW_BURST_TTL_SECONDS = 60; // 1 minute anti-F5 burst guard
const VIEW_HLL_TTL_SECONDS = 48 * 60 * 60; // 48 hours for daily HyperLogLog

export class AnalyticsService {
  private readonly analyticsRepository: IAnalyticsRepository;
  private readonly postRepository: IPostRepository;
  private readonly redisClient: RedisClient;
  private readonly cache: RedisCache;

  constructor(
    analyticsRepository: IAnalyticsRepository,
    postRepository: IPostRepository,
    redisClient: RedisClient = RedisClient.getInstance(),
    cache: RedisCache = new RedisCache(),
  ) {
    this.analyticsRepository = analyticsRepository;
    this.postRepository = postRepository;
    this.redisClient = redisClient;
    this.cache = cache;
  }

  private getUtcDateString(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  private extractReferrerDomain(referrer?: string | null): string | null {
    if (!referrer || !referrer.trim()) return null;
    try {
      const parsed = new URL(referrer.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      return parsed.hostname.toLowerCase();
    } catch {
      return null;
    }
  }

  private buildVisitorFingerprint(
    postId: number,
    ip: string | null,
    userAgent: string | null,
  ): string {
    return crypto
      .createHash('sha256')
      .update(`${ip ?? 'unknown'}|${userAgent ?? 'unknown'}|${postId}`)
      .digest('hex');
  }

  public async recordPostView(
    slug: string,
    clientIp: string | null,
    userAgent: string | null,
    referrer?: string | null,
  ): Promise<IRecordViewResult> {
    const post = await this.postRepository.findBySlug(slug, true);
    if (!post || !post.isPublished()) {
      throw AppError.notFound('Post not found');
    }

    const today = this.getUtcDateString(new Date());
    const fingerprint = this.buildVisitorFingerprint(
      post.id,
      clientIp,
      userAgent,
    );

    const burstKey = `analytics:view:burst:${post.id}:${fingerprint}`;
    const hllKey = `analytics:view:hll:${today}:${post.id}`;

    let shouldCount = true;
    let isUnique = false;

    try {
      const redis = this.redisClient.getClient();
      const burstResult = await redis.set(
        burstKey,
        '1',
        'EX',
        VIEW_BURST_TTL_SECONDS,
        'NX',
      );
      if (burstResult !== 'OK') {
        shouldCount = false;
      } else {
        const addedToHll = await redis.pfadd(hllKey, fingerprint);
        await redis.expire(hllKey, VIEW_HLL_TTL_SECONDS);
        isUnique = addedToHll === 1;
      }
    } catch (error) {
      logger.warn(
        { err: error, slug },
        'Redis view deduplication failed; falling back to direct DB record',
      );
      shouldCount = true;
      isUnique = false;
    }

    if (!shouldCount) {
      return {
        postId: post.id,
        slug: post.slug,
        viewsCount: post.viewsCount,
        counted: false,
      };
    }

    const referrerDomain = this.extractReferrerDomain(referrer);
    const [updatedViewsCount] = await Promise.all([
      this.postRepository.incrementViews(post.id, 1),
      this.analyticsRepository.recordDailyView(
        post.id,
        today,
        isUnique,
        referrerDomain,
      ),
    ]);

    await this.cache.del(this.cache.buildPostSlugKey(post.slug));

    return {
      postId: post.id,
      slug: post.slug,
      viewsCount: updatedViewsCount,
      counted: true,
    };
  }

  public async getDashboardAnalytics(
    range: AnalyticsRange = '7d',
  ): Promise<IAnalyticsDashboardResponse> {
    const days = range === '90d' ? 90 : range === '30d' ? 30 : 7;
    const end = new Date();
    const start = new Date();
    start.setUTCDate(end.getUTCDate() - (days - 1));

    const startDate = this.getUtcDateString(start);
    const endDate = this.getUtcDateString(end);

    const [rawDaily, topPosts, topReferrers, snapshot] = await Promise.all([
      this.analyticsRepository.getDailyViews(startDate, endDate),
      this.analyticsRepository.getTopPosts(startDate, 10),
      this.analyticsRepository.getTopReferrers(startDate, 10),
      this.analyticsRepository.getCountsSnapshot(),
    ]);

    const dailyMap = new Map<string, IDailyViewPoint>();
    for (const row of rawDaily) {
      dailyMap.set(row.date, row);
    }

    const dailyViews: IDailyViewPoint[] = [];
    let periodViews = 0;
    let periodUniqueViews = 0;

    for (let i = days - 1; i >= 0; i--) {
      const cursor = new Date(end);
      cursor.setUTCDate(end.getUTCDate() - i);
      const dateKey = this.getUtcDateString(cursor);
      const existing = dailyMap.get(dateKey);
      const views = existing?.views ?? 0;
      const uniqueViews = existing?.uniqueViews ?? 0;
      periodViews += views;
      periodUniqueViews += uniqueViews;
      dailyViews.push({
        date: dateKey,
        views,
        uniqueViews,
      });
    }

    return {
      range,
      summary: {
        ...snapshot,
        periodViews,
        periodUniqueViews,
      },
      dailyViews,
      topPosts,
      topReferrers,
    };
  }
}
