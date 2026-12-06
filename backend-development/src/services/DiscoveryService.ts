import { appConfig } from '../config/app.config.js';
import { RedisCache } from '../redis/RedisCache.js';
import {
  DiscoveryPostRecord,
  DiscoveryRepository,
} from '../repositories/DiscoveryRepository.js';
import { AppError } from '../utils/AppError.js';
import { SlugUtil } from '../utils/SlugUtil.js';

export interface SeriesSummary {
  name: string;
  slug: string;
  postCount: number;
  totalReadingMinutes: number;
  coverImage: string | null;
  description: string | null;
  firstPublishedAt: Date | null;
  lastPublishedAt: Date | null;
  categories: { name: string; slug: string }[];
}

export interface SeriesDetail extends SeriesSummary {
  posts: DiscoveryPostRecord[];
}

/**
 * Keys live under `cache:posts:public:` so the existing post write paths
 * (RedisCache.invalidatePostsCache) also invalidate discovery data.
 */
const CACHE_PREFIX = 'cache:posts:public:discover:';

export class DiscoveryService {
  private readonly repository: DiscoveryRepository;
  private readonly cache: RedisCache;

  constructor(
    repository: DiscoveryRepository = new DiscoveryRepository(),
    cache: RedisCache = new RedisCache(),
  ) {
    this.repository = repository;
    this.cache = cache;
  }

  public async getArchive(): Promise<DiscoveryPostRecord[]> {
    const key = `${CACHE_PREFIX}archive`;
    const cached = await this.cache.get<DiscoveryPostRecord[]>(key);
    if (cached) return cached;
    const posts = await this.repository.findPublishedForArchive();
    await this.cache.set(key, posts, appConfig.cacheTtl.publicPostsListSeconds);
    return posts;
  }

  private async getSeriesDetails(): Promise<SeriesDetail[]> {
    const key = `${CACHE_PREFIX}series`;
    const cached = await this.cache.get<SeriesDetail[]>(key);
    if (cached) return cached;

    const posts = await this.repository.findPublishedInSeries();
    const groups = new Map<string, SeriesDetail>();
    for (const post of posts) {
      const name = (post.seriesName ?? '').trim();
      const slug = SlugUtil.generate(name);
      if (!slug) continue;
      let group = groups.get(slug);
      if (!group) {
        group = {
          name,
          slug,
          postCount: 0,
          totalReadingMinutes: 0,
          coverImage: null,
          description: null,
          firstPublishedAt: null,
          lastPublishedAt: null,
          categories: [],
          posts: [],
        };
        groups.set(slug, group);
      }
      group.posts.push(post);
      group.postCount += 1;
      group.totalReadingMinutes += post.readingMinutes;
      group.coverImage ??= post.coverImage;
      group.description ??= post.excerpt;
      if (
        post.category &&
        !group.categories.some((c) => c.slug === post.category?.slug)
      ) {
        group.categories.push(post.category);
      }
      if (post.publishedAt) {
        const time = new Date(post.publishedAt).getTime();
        if (
          !group.firstPublishedAt ||
          time < new Date(group.firstPublishedAt).getTime()
        ) {
          group.firstPublishedAt = post.publishedAt;
        }
        if (
          !group.lastPublishedAt ||
          time > new Date(group.lastPublishedAt).getTime()
        ) {
          group.lastPublishedAt = post.publishedAt;
        }
      }
    }

    const series = [...groups.values()].sort((a, b) => {
      const at = a.lastPublishedAt ? new Date(a.lastPublishedAt).getTime() : 0;
      const bt = b.lastPublishedAt ? new Date(b.lastPublishedAt).getTime() : 0;
      return bt - at;
    });
    await this.cache.set(
      key,
      series,
      appConfig.cacheTtl.publicPostsListSeconds,
    );
    return series;
  }

  public async listSeries(): Promise<SeriesSummary[]> {
    const series = await this.getSeriesDetails();
    return series.map(({ posts: _posts, ...summary }) => summary);
  }

  public async getSeriesBySlug(slug: string): Promise<SeriesDetail> {
    const normalized = SlugUtil.generate(slug);
    const series = await this.getSeriesDetails();
    const match = series.find((item) => item.slug === normalized);
    if (!match) {
      throw AppError.notFound('Series not found');
    }
    return match;
  }
}
