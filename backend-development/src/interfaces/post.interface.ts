import { PostStatus } from '../types/post.types.js';
import { ICategoryProps } from './category.interface.js';
import { ITagProps } from './tag.interface.js';

export interface IPostRevisionProps {
  id: number;
  postId: number;
  title: string;
  excerpt: string | null;
  content: string;
  createdAt: Date;
}

export interface IPostProps {
  id: number;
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
  viewsCount: number;
  wordCount: number;
  readingTimeMinutes: number;
  publishedAt: Date | null;
  scheduledAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  categories?: ICategoryProps[];
  tags?: ITagProps[];
}

export interface ICreatePostDto {
  title: string;
  slug?: string;
  excerpt?: string | null;
  content: string;
  coverImage?: string | null;
  coverImagePublicId?: string | null;
  coverImageBuffer?: Buffer;
  metaTitle?: string | null;
  metaDescription?: string | null;
  coverCaption?: string | null;
  canonicalUrl?: string | null;
  status?: PostStatus;
  scheduledAt?: Date | string | null;
  isFeatured?: boolean;
  seriesName?: string | null;
  seriesOrder?: number | null;
  categoryIds?: number[];
  tagIds?: number[];
}

export interface IUpdatePostDto {
  title?: string;
  slug?: string;
  excerpt?: string | null;
  content?: string;
  coverImage?: string | null;
  coverImagePublicId?: string | null;
  coverImageBuffer?: Buffer;
  metaTitle?: string | null;
  metaDescription?: string | null;
  coverCaption?: string | null;
  canonicalUrl?: string | null;
  status?: PostStatus;
  scheduledAt?: Date | string | null;
  isFeatured?: boolean;
  seriesName?: string | null;
  seriesOrder?: number | null;
  categoryIds?: number[];
  tagIds?: number[];
}
