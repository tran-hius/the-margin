import { PostStatus } from '../types/post.types.js';
import { ICategoryProps } from './category.interface.js';
import { ITagProps } from './tag.interface.js';

export interface IPostProps {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  coverImagePublicId: string | null;
  status: PostStatus;
  publishedAt: Date | null;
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
  status?: PostStatus;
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
  status?: PostStatus;
  categoryIds?: number[];
  tagIds?: number[];
}
