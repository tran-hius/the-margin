import { SearchRepository } from '../repositories/SearchRepository.js';
import { TextSegment, TextUtil } from '../utils/TextUtil.js';
import { logger } from '../utils/Logger.js';

export interface SearchResultItem {
  id: number;
  slug: string;
  title: string;
  titleSegments: TextSegment[];
  snippet: TextSegment[];
  coverImage: string | null;
  publishedAt: Date | null;
  seriesName: string | null;
  category: { name: string; slug: string } | null;
  readingMinutes: number;
  score: number;
}

export interface SearchResult {
  query: string;
  terms: string[];
  items: SearchResultItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const SYNC_INTERVAL_MS = 15_000;

export class SearchService {
  private readonly searchRepository: SearchRepository;
  private static lastSyncAt = 0;
  private static syncing: Promise<void> | null = null;

  constructor(searchRepository: SearchRepository = new SearchRepository()) {
    this.searchRepository = searchRepository;
  }

  /** Refreshes stale index rows, at most once per SYNC_INTERVAL_MS per process. */
  private async ensureIndex(): Promise<void> {
    if (Date.now() - SearchService.lastSyncAt < SYNC_INTERVAL_MS) return;
    if (!SearchService.syncing) {
      SearchService.syncing = this.searchRepository
        .syncIndex()
        .then(() => {
          SearchService.lastSyncAt = Date.now();
        })
        .catch((error: unknown) => {
          logger.error({ err: error }, 'Search index sync failed');
        })
        .finally(() => {
          SearchService.syncing = null;
        });
    }
    await SearchService.syncing;
  }

  public async search(
    query: string,
    page: number,
    limit: number,
  ): Promise<SearchResult> {
    const terms = TextUtil.tokenize(query);
    if (terms.length === 0) {
      return {
        query,
        terms,
        items: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      };
    }

    await this.ensureIndex();
    const { items, total } = await this.searchRepository.search(
      terms,
      page,
      limit,
    );

    return {
      query,
      terms,
      items: items.map((hit) => {
        const plain = TextUtil.markdownToPlain(hit.content);
        const source = TextUtil.fold(hit.excerpt ?? '');
        const excerptHasHit =
          !!hit.excerpt && terms.some((t) => source.includes(t));
        return {
          id: hit.id,
          slug: hit.slug,
          title: hit.title,
          titleSegments: TextUtil.highlightText(hit.title, terms),
          snippet: TextUtil.buildSnippet(
            excerptHasHit ? (hit.excerpt ?? '') : plain || (hit.excerpt ?? ''),
            terms,
          ),
          coverImage: hit.coverImage,
          publishedAt: hit.publishedAt,
          seriesName: hit.seriesName,
          category:
            hit.categoryName && hit.categorySlug
              ? { name: hit.categoryName, slug: hit.categorySlug }
              : null,
          readingMinutes: TextUtil.estimateReadingMinutes(plain),
          score: hit.score,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
