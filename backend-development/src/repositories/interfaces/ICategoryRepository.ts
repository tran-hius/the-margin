import { Category } from '../../entities/Category.js';

export interface ICategoryRepository {
  findAll(): Promise<Category[]>;
  findById(id: number): Promise<Category | null>;
  findBySlug(slug: string): Promise<Category | null>;
  findByName(name: string): Promise<Category | null>;
  findByIds(ids: number[]): Promise<Category[]>;
  create(data: {
    name: string;
    slug: string;
    description: string | null;
  }): Promise<Category>;
  update(
    id: number,
    data: { name: string; slug: string; description: string | null },
  ): Promise<Category | null>;
  delete(id: number): Promise<boolean>;
  countPostsByCategoryId(categoryId: number): Promise<number>;
}
