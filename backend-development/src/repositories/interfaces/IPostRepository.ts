import { Post } from '../../entities/Post.js';
import { IPostRevisionProps } from '../../interfaces/post.interface.js';
import { PaginatedResult } from '../../types/api.types.js';
import { PostQueryFilter, PostStatus } from '../../types/post.types.js';

export interface IPostCreatePersistence {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  coverImagePublicId: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  coverCaption: string | null;
  canonicalUrl: string | null;
  status: PostStatus;
  isFeatured: boolean;
  seriesName: string | null;
  seriesOrder: number | null;
  wordCount: number;
  readingTimeMinutes: number;
  publishedAt: Date | null;
  scheduledAt?: Date | null;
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
  metaTitle: string | null;
  metaDescription: string | null;
  coverCaption: string | null;
  canonicalUrl: string | null;
  status: PostStatus;
  isFeatured: boolean;
  seriesName: string | null;
  seriesOrder: number | null;
  wordCount: number;
  readingTimeMinutes: number;
  publishedAt: Date | null;
  scheduledAt?: Date | null;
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
  incrementViews(id: number, amount?: number): Promise<number>;
  createRevision(
    postId: number,
    data: { title: string; excerpt: string | null; content: string },
  ): Promise<IPostRevisionProps>;
  getRevisions(postId: number): Promise<IPostRevisionProps[]>;
  publishDueScheduledPosts(): Promise<string[]>;
}
