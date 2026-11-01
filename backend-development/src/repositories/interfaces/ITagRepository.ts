import { Tag } from '../../entities/Tag.js';

export interface ITagRepository {
  findAll(): Promise<Tag[]>;
  findById(id: number): Promise<Tag | null>;
  findBySlug(slug: string): Promise<Tag | null>;
  findByName(name: string): Promise<Tag | null>;
  findByIds(ids: number[]): Promise<Tag[]>;
  create(data: { name: string; slug: string }): Promise<Tag>;
  update(id: number, data: { name: string; slug: string }): Promise<Tag | null>;
  delete(id: number): Promise<boolean>;
}
