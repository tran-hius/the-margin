import { Post } from '../../entities/Post.js';
import { PaginatedResult } from '../../types/api.types.js';
import { PostQueryFilter, PostStatus } from '../../types/post.types.js';

export interface IPostCreatePersistence {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  coverImagePublicId: string | null;
  status: PostStatus;
  publishedAt: Date | null;
  categoryIds: number[];
  tagIds: number[];
}

export interface IPostUpdatePersistence {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  coverImagePublicId: string | null;
  status: PostStatus;
  publishedAt: Date | null;
  categoryIds?: number[];
  tagIds?: number[];
}

export interface IPostRepository {
  findMany(filter: PostQueryFilter): Promise<PaginatedResult<Post>>;
  findById(id: number): Promise<Post | null>;
  findBySlug(slug: string, onlyPublished?: boolean): Promise<Post | null>;
  create(data: IPostCreatePersistence): Promise<Post>;
  update(id: number, data: IPostUpdatePersistence): Promise<Post | null>;
  updateStatus(
    id: number,
    status: PostStatus,
    publishedAt: Date | null,
  ): Promise<Post | null>;
  delete(id: number): Promise<boolean>;
}
