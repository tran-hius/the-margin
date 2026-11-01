import {
  ICreateTagDto,
  ITagProps,
  IUpdateTagDto,
} from '../interfaces/tag.interface.js';
import { RedisCache } from '../redis/RedisCache.js';
import { ITagRepository } from '../repositories/interfaces/ITagRepository.js';
import { AppError } from '../utils/AppError.js';
import { SlugUtil } from '../utils/SlugUtil.js';

export class TagService {
  private readonly tagRepository: ITagRepository;
  private readonly cache: RedisCache;

  constructor(
    tagRepository: ITagRepository,
    cache: RedisCache = new RedisCache(),
  ) {
    this.tagRepository = tagRepository;
    this.cache = cache;
  }

  public async getAllTags(): Promise<ITagProps[]> {
    const cacheKey = this.cache.getTagsKey();
    const cached = await this.cache.get<ITagProps[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const tags = await this.tagRepository.findAll();
    const result = tags.map((t) => t.toJSON());

    await this.cache.set(cacheKey, result, this.cache.ttl.tagsSeconds);
    return result;
  }

  public async createTag(dto: ICreateTagDto): Promise<ITagProps> {
    const name = dto.name.trim();
    const slug = dto.slug
      ? SlugUtil.generate(dto.slug)
      : SlugUtil.generate(name);

    if (!slug) {
      throw AppError.badRequest('Unable to generate a valid slug for tag');
    }

    const existingByName = await this.tagRepository.findByName(name);
    if (existingByName) {
      throw AppError.conflict('Tag name already exists');
    }

    const existingBySlug = await this.tagRepository.findBySlug(slug);
    if (existingBySlug) {
      throw AppError.conflict('Tag slug already exists');
    }

    const created = await this.tagRepository.create({ name, slug });
    await this.cache.invalidateTagsCache();
    return created.toJSON();
  }

  public async updateTag(id: number, dto: IUpdateTagDto): Promise<ITagProps> {
    const existing = await this.tagRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Tag not found');
    }

    const name = dto.name !== undefined ? dto.name.trim() : existing.name;
    const slug =
      dto.slug !== undefined ? SlugUtil.generate(dto.slug) : existing.slug;

    if (!slug) {
      throw AppError.badRequest('Invalid tag slug');
    }

    if (name.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicateName = await this.tagRepository.findByName(name);
      if (duplicateName && duplicateName.id !== id) {
        throw AppError.conflict('Tag name already exists');
      }
    }

    if (slug !== existing.slug) {
      const duplicateSlug = await this.tagRepository.findBySlug(slug);
      if (duplicateSlug && duplicateSlug.id !== id) {
        throw AppError.conflict('Tag slug already exists');
      }
    }

    const updated = await this.tagRepository.update(id, { name, slug });
    if (!updated) {
      throw AppError.notFound('Tag not found');
    }

    await this.cache.invalidateTagsCache();
    return updated.toJSON();
  }

  public async deleteTag(id: number): Promise<void> {
    const existing = await this.tagRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Tag not found');
    }

    await this.tagRepository.delete(id);
    await this.cache.invalidateTagsCache();
  }
}
