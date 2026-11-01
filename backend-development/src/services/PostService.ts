import {
  ICreatePostDto,
  IPostProps,
  IUpdatePostDto,
} from '../interfaces/post.interface.js';
import { IImageStorageService } from '../interfaces/upload.interface.js';
import { RedisCache } from '../redis/RedisCache.js';
import { ICategoryRepository } from '../repositories/interfaces/ICategoryRepository.js';
import { IPostRepository } from '../repositories/interfaces/IPostRepository.js';
import { ITagRepository } from '../repositories/interfaces/ITagRepository.js';
import { PaginatedResult } from '../types/api.types.js';
import { PostQueryFilter } from '../types/post.types.js';
import { AppError } from '../utils/AppError.js';
import { SlugUtil } from '../utils/SlugUtil.js';
import { CloudinaryService } from './CloudinaryService.js';

export class PostService {
  private readonly postRepository: IPostRepository;
  private readonly categoryRepository: ICategoryRepository;
  private readonly tagRepository: ITagRepository;
  private readonly imageStorageService: IImageStorageService;
  private readonly cache: RedisCache;

  constructor(
    postRepository: IPostRepository,
    categoryRepository: ICategoryRepository,
    tagRepository: ITagRepository,
    imageStorageService: IImageStorageService = new CloudinaryService(),
    cache: RedisCache = new RedisCache(),
  ) {
    this.postRepository = postRepository;
    this.categoryRepository = categoryRepository;
    this.tagRepository = tagRepository;
    this.imageStorageService = imageStorageService;
    this.cache = cache;
  }

  private async validateCategoryAndTagIds(
    categoryIds?: number[],
    tagIds?: number[],
  ): Promise<void> {
    if (categoryIds && categoryIds.length > 0) {
      const uniqueCategoryIds = [...new Set(categoryIds)];
      const foundCategories =
        await this.categoryRepository.findByIds(uniqueCategoryIds);
      if (foundCategories.length !== uniqueCategoryIds.length) {
        throw AppError.badRequest('One or more categoryIds do not exist');
      }
    }

    if (tagIds && tagIds.length > 0) {
      const uniqueTagIds = [...new Set(tagIds)];
      const foundTags = await this.tagRepository.findByIds(uniqueTagIds);
      if (foundTags.length !== uniqueTagIds.length) {
        throw AppError.badRequest('One or more tagIds do not exist');
      }
    }
  }

  public async getAllPostsForAdmin(
    filter: PostQueryFilter,
  ): Promise<PaginatedResult<IPostProps>> {
    const result = await this.postRepository.findMany(filter);
    return {
      items: result.items.map((post) => post.toJSON()),
      pagination: result.pagination,
    };
  }

  public async getPublishedPosts(
    filter: Omit<PostQueryFilter, 'status'>,
  ): Promise<PaginatedResult<IPostProps>> {
    const publicFilter: PostQueryFilter = {
      ...filter,
      status: 'PUBLISHED',
      sortBy: filter.sortBy ?? 'published_at',
      sortOrder: filter.sortOrder ?? 'DESC',
    };

    const cacheKey = this.cache.buildPublicPostsKey(
      JSON.stringify(publicFilter),
    );
    const cached = await this.cache.get<PaginatedResult<IPostProps>>(cacheKey);
    if (cached) {
      return cached;
    }

    const result = await this.postRepository.findMany(publicFilter);
    const payload: PaginatedResult<IPostProps> = {
      items: result.items.map((post) => post.toJSON()),
      pagination: result.pagination,
    };

    await this.cache.set(
      cacheKey,
      payload,
      this.cache.ttl.publicPostsListSeconds,
    );
    return payload;
  }

  public async getPostByIdForAdmin(id: number): Promise<IPostProps> {
    const post = await this.postRepository.findById(id);
    if (!post) {
      throw AppError.notFound('Post not found');
    }
    return post.toJSON();
  }

  public async getPublishedPostBySlug(slug: string): Promise<IPostProps> {
    const cacheKey = this.cache.buildPostSlugKey(slug);
    const cached = await this.cache.get<IPostProps>(cacheKey);
    if (cached) {
      return cached;
    }

    const post = await this.postRepository.findBySlug(slug, true);
    if (!post || !post.isPublished()) {
      throw AppError.notFound('Post not found');
    }

    const payload = post.toJSON();
    await this.cache.set(cacheKey, payload, this.cache.ttl.postDetailSeconds);
    return payload;
  }

  public async createPost(dto: ICreatePostDto): Promise<IPostProps> {
    const title = dto.title.trim();
    const slug = dto.slug
      ? SlugUtil.generate(dto.slug)
      : SlugUtil.generate(title);

    if (!slug) {
      throw AppError.badRequest('Unable to generate a valid slug for post');
    }

    const existingSlug = await this.postRepository.findBySlug(slug, false);
    if (existingSlug) {
      throw AppError.conflict('Post slug already exists');
    }

    await this.validateCategoryAndTagIds(dto.categoryIds, dto.tagIds);

    let coverImage = dto.coverImage ?? null;
    let coverImagePublicId = dto.coverImagePublicId ?? null;

    if (dto.coverImageBuffer) {
      const uploaded = await this.imageStorageService.uploadImage(
        dto.coverImageBuffer,
      );
      coverImage = uploaded.url;
      coverImagePublicId = uploaded.publicId;
    }

    const status = dto.status ?? 'DRAFT';
    const publishedAt = status === 'PUBLISHED' ? new Date() : null;

    const created = await this.postRepository.create({
      title,
      slug,
      excerpt: dto.excerpt ?? null,
      content: dto.content,
      coverImage,
      coverImagePublicId,
      status,
      publishedAt,
      categoryIds: dto.categoryIds ?? [],
      tagIds: dto.tagIds ?? [],
    });

    await this.cache.invalidatePostsCache(created.slug);
    return created.toJSON();
  }

  public async updatePost(
    id: number,
    dto: IUpdatePostDto,
  ): Promise<IPostProps> {
    const existing = await this.postRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Post not found');
    }

    const title = dto.title !== undefined ? dto.title.trim() : existing.title;

    // Requirement 7.2: When updating title, do NOT automatically change slug unless Admin explicitly requests it
    const slug =
      dto.slug !== undefined ? SlugUtil.generate(dto.slug) : existing.slug;

    if (!slug) {
      throw AppError.badRequest('Invalid post slug');
    }

    if (slug !== existing.slug) {
      const duplicateSlug = await this.postRepository.findBySlug(slug, false);
      if (duplicateSlug && duplicateSlug.id !== id) {
        throw AppError.conflict('Post slug already exists');
      }
    }

    await this.validateCategoryAndTagIds(dto.categoryIds, dto.tagIds);

    let coverImage =
      dto.coverImage !== undefined ? dto.coverImage : existing.coverImage;
    let coverImagePublicId =
      dto.coverImagePublicId !== undefined
        ? dto.coverImagePublicId
        : existing.coverImagePublicId;

    if (dto.coverImageBuffer) {
      const uploaded = await this.imageStorageService.uploadImage(
        dto.coverImageBuffer,
      );
      coverImage = uploaded.url;
      coverImagePublicId = uploaded.publicId;
    } else if (dto.coverImage === null) {
      coverImagePublicId = null;
    }

    // If old post had a Cloudinary image that was replaced or cleared, delete the old asset from Cloudinary
    if (
      existing.coverImagePublicId &&
      existing.coverImagePublicId !== coverImagePublicId
    ) {
      await this.imageStorageService.deleteImage(existing.coverImagePublicId);
    }

    const status = dto.status ?? existing.status;
    let publishedAt = existing.publishedAt;
    if (status === 'PUBLISHED' && !publishedAt) {
      publishedAt = new Date();
    } else if (status === 'DRAFT') {
      publishedAt = null;
    }

    const updated = await this.postRepository.update(id, {
      title,
      slug,
      excerpt: dto.excerpt !== undefined ? dto.excerpt : existing.excerpt,
      content: dto.content !== undefined ? dto.content : existing.content,
      coverImage,
      coverImagePublicId,
      status,
      publishedAt,
      categoryIds: dto.categoryIds,
      tagIds: dto.tagIds,
    });

    if (!updated) {
      throw AppError.notFound('Post not found');
    }

    await this.cache.invalidatePostsCache(existing.slug);
    if (updated.slug !== existing.slug) {
      await this.cache.invalidatePostsCache(updated.slug);
    }

    return updated.toJSON();
  }

  public async publishPost(id: number): Promise<IPostProps> {
    const existing = await this.postRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Post not found');
    }

    const publishedAt = existing.publishedAt ?? new Date();
    const updated = await this.postRepository.updateStatus(
      id,
      'PUBLISHED',
      publishedAt,
    );
    if (!updated) {
      throw AppError.notFound('Post not found');
    }

    await this.cache.invalidatePostsCache(updated.slug);
    return updated.toJSON();
  }

  public async unpublishPost(id: number): Promise<IPostProps> {
    const existing = await this.postRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Post not found');
    }

    const updated = await this.postRepository.updateStatus(id, 'DRAFT', null);
    if (!updated) {
      throw AppError.notFound('Post not found');
    }

    await this.cache.invalidatePostsCache(updated.slug);
    return updated.toJSON();
  }

  public async deletePost(id: number): Promise<void> {
    const existing = await this.postRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Post not found');
    }

    await this.postRepository.delete(id);

    if (existing.coverImagePublicId) {
      await this.imageStorageService.deleteImage(existing.coverImagePublicId);
    }

    await this.cache.invalidatePostsCache(existing.slug);
  }
}
