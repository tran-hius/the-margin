import { describe, expect, it, vi } from 'vitest';
import { Post } from '../entities/Post.js';
import { PostService } from '../services/PostService.js';
import type { IPostRepository } from '../repositories/interfaces/IPostRepository.js';
import type { ICategoryRepository } from '../repositories/interfaces/ICategoryRepository.js';
import type { ITagRepository } from '../repositories/interfaces/ITagRepository.js';
import type { IImageStorageService } from '../interfaces/upload.interface.js';
import type { RedisCache } from '../redis/RedisCache.js';

function makePost(overrides: Partial<ConstructorParameters<typeof Post>[0]> = {}) {
  return new Post({
    id: 1,
    title: 'Editorial Grid Design',
    slug: 'editorial-grid-design',
    excerpt: 'On layout discipline',
    content: 'Full markdown body',
    coverImage: null,
    coverImagePublicId: null,
    metaTitle: null,
    metaDescription: null,
    coverCaption: null,
    canonicalUrl: null,
    status: 'DRAFT',
    isFeatured: false,
    seriesName: null,
    seriesOrder: null,
    viewsCount: 0,
    wordCount: 3,
    readingTimeMinutes: 1,
    publishedAt: null,
    scheduledAt: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    categories: [],
    tags: [],
    ...overrides,
  });
}

describe('PostService', () => {
  const buildDeps = () => {
    const postRepo = {
      findMany: vi.fn(),
      findById: vi.fn(),
      findBySlug: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateStatus: vi.fn(),
      delete: vi.fn(),
      createRevision: vi.fn(),
      getRevisions: vi.fn(),
    } as unknown as IPostRepository;

    const categoryRepo = {
      findByIds: vi.fn().mockResolvedValue([]),
    } as unknown as ICategoryRepository;

    const tagRepo = {
      findByIds: vi.fn().mockResolvedValue([]),
    } as unknown as ITagRepository;

    const storage = {
      uploadImage: vi.fn(),
      deleteImage: vi.fn(),
    } as unknown as IImageStorageService;

    const cache = {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue(undefined),
      del: vi.fn().mockResolvedValue(undefined),
      invalidatePostsCache: vi.fn().mockResolvedValue(undefined),
      buildPublicPostsKey: vi.fn((q: string) => `k:${q}`),
      buildPostSlugKey: vi.fn((s: string) => `s:${s}`),
      ttl: { publicPostsListSeconds: 60, postDetailSeconds: 60 },
    } as unknown as RedisCache;

    return {
      postRepo,
      categoryRepo,
      tagRepo,
      storage,
      cache,
      service: new PostService(postRepo, categoryRepo, tagRepo, storage, cache),
    };
  };

  it('rejects creating a post when slug already exists', async () => {
    const { postRepo, service } = buildDeps();
    vi.mocked(postRepo.findBySlug).mockResolvedValue(makePost());

    await expect(
      service.createPost({
        title: 'Editorial Grid Design',
        content: 'Body',
      }),
    ).rejects.toThrow('Post slug already exists');
  });

  it('creates a post and invalidates public cache', async () => {
    const { postRepo, cache, service } = buildDeps();
    vi.mocked(postRepo.findBySlug).mockResolvedValue(null);
    vi.mocked(postRepo.create).mockResolvedValue(makePost());

    const created = await service.createPost({
      title: 'Editorial Grid Design',
      content: 'Body',
    });

    expect(created.slug).toBe('editorial-grid-design');
    expect(cache.invalidatePostsCache).toHaveBeenCalledWith(
      'editorial-grid-design',
    );
  });

  it('publishes an existing draft post', async () => {
    const { postRepo, service } = buildDeps();
    vi.mocked(postRepo.findById).mockResolvedValue(makePost());
    vi.mocked(postRepo.updateStatus).mockResolvedValue(
      makePost({ status: 'PUBLISHED', publishedAt: new Date() }),
    );

    const published = await service.publishPost(1);
    expect(published.status).toBe('PUBLISHED');
    expect(published.publishedAt).toBeTruthy();
  });
});
