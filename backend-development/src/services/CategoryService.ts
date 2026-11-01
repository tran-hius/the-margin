import {
  ICategoryProps,
  ICreateCategoryDto,
  IUpdateCategoryDto,
} from '../interfaces/category.interface.js';
import { RedisCache } from '../redis/RedisCache.js';
import { ICategoryRepository } from '../repositories/interfaces/ICategoryRepository.js';
import { AppError } from '../utils/AppError.js';
import { SlugUtil } from '../utils/SlugUtil.js';

export class CategoryService {
  private readonly categoryRepository: ICategoryRepository;
  private readonly cache: RedisCache;

  constructor(
    categoryRepository: ICategoryRepository,
    cache: RedisCache = new RedisCache(),
  ) {
    this.categoryRepository = categoryRepository;
    this.cache = cache;
  }

  public async getAllCategories(): Promise<ICategoryProps[]> {
    const cacheKey = this.cache.getCategoriesKey();
    const cached = await this.cache.get<ICategoryProps[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const categories = await this.categoryRepository.findAll();
    const result = categories.map((c) => c.toJSON());

    await this.cache.set(cacheKey, result, this.cache.ttl.categoriesSeconds);
    return result;
  }

  public async getCategoryById(id: number): Promise<ICategoryProps> {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw AppError.notFound('Category not found');
    }
    return category.toJSON();
  }

  public async createCategory(
    dto: ICreateCategoryDto,
  ): Promise<ICategoryProps> {
    const name = dto.name.trim();
    const slug = dto.slug
      ? SlugUtil.generate(dto.slug)
      : SlugUtil.generate(name);

    if (!slug) {
      throw AppError.badRequest('Unable to generate a valid slug for category');
    }

    const existingByName = await this.categoryRepository.findByName(name);
    if (existingByName) {
      throw AppError.conflict('Category name already exists');
    }

    const existingBySlug = await this.categoryRepository.findBySlug(slug);
    if (existingBySlug) {
      throw AppError.conflict('Category slug already exists');
    }

    const created = await this.categoryRepository.create({
      name,
      slug,
      description: dto.description ?? null,
    });

    await this.cache.invalidateCategoriesCache();
    return created.toJSON();
  }

  public async updateCategory(
    id: number,
    dto: IUpdateCategoryDto,
  ): Promise<ICategoryProps> {
    const existing = await this.categoryRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Category not found');
    }

    const name = dto.name !== undefined ? dto.name.trim() : existing.name;
    const slug =
      dto.slug !== undefined ? SlugUtil.generate(dto.slug) : existing.slug;
    const description =
      dto.description !== undefined ? dto.description : existing.description;

    if (!slug) {
      throw AppError.badRequest('Invalid category slug');
    }

    if (name.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicateName = await this.categoryRepository.findByName(name);
      if (duplicateName && duplicateName.id !== id) {
        throw AppError.conflict('Category name already exists');
      }
    }

    if (slug !== existing.slug) {
      const duplicateSlug = await this.categoryRepository.findBySlug(slug);
      if (duplicateSlug && duplicateSlug.id !== id) {
        throw AppError.conflict('Category slug already exists');
      }
    }

    const updated = await this.categoryRepository.update(id, {
      name,
      slug,
      description,
    });

    if (!updated) {
      throw AppError.notFound('Category not found');
    }

    await this.cache.invalidateCategoriesCache();
    return updated.toJSON();
  }

  public async deleteCategory(id: number): Promise<void> {
    const existing = await this.categoryRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Category not found');
    }

    const postCount = await this.categoryRepository.countPostsByCategoryId(id);
    if (postCount > 0) {
      throw AppError.conflict(
        `Cannot delete category because it is currently assigned to ${postCount} post(s)`,
      );
    }

    await this.categoryRepository.delete(id);
    await this.cache.invalidateCategoriesCache();
  }
}
