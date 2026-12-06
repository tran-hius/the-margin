import { ICategoryProps } from '../interfaces/category.interface.js';
import { IPostProps } from '../interfaces/post.interface.js';
import { ITagProps } from '../interfaces/tag.interface.js';
import { PostStatus } from '../types/post.types.js';

export class Post {
  public readonly id: number;
  public readonly title: string;
  public readonly slug: string;
  public readonly excerpt: string | null;
  public readonly content: string;
  public readonly coverImage: string | null;
  public readonly coverImagePublicId: string | null;
  public readonly status: PostStatus;
  public readonly isFeatured: boolean;
  public readonly seriesName: string | null;
  public readonly seriesOrder: number | null;
  public readonly publishedAt: Date | null;
  public readonly scheduledAt: Date | null;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;
  public readonly categories: ICategoryProps[];
  public readonly tags: ITagProps[];

  constructor(props: IPostProps) {
    this.id = props.id;
    this.title = props.title;
    this.slug = props.slug;
    this.excerpt = props.excerpt;
    this.content = props.content;
    this.coverImage = props.coverImage;
    this.coverImagePublicId = props.coverImagePublicId;
    this.status = props.status;
    this.isFeatured = Boolean(props.isFeatured);
    this.seriesName = props.seriesName ?? null;
    this.seriesOrder = props.seriesOrder ?? null;
    this.publishedAt = props.publishedAt;
    this.scheduledAt = props.scheduledAt ?? null;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.categories = props.categories ?? [];
    this.tags = props.tags ?? [];
  }

  public isPublished(): boolean {
    return this.status === 'PUBLISHED' && this.publishedAt !== null;
  }

  public toJSON(): IPostProps {
    return {
      id: this.id,
      title: this.title,
      slug: this.slug,
      excerpt: this.excerpt,
      content: this.content,
      coverImage: this.coverImage,
      coverImagePublicId: this.coverImagePublicId,
      status: this.status,
      isFeatured: this.isFeatured,
      seriesName: this.seriesName,
      seriesOrder: this.seriesOrder,
      publishedAt: this.publishedAt,
      scheduledAt: this.scheduledAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      categories: this.categories,
      tags: this.tags,
    };
  }
}
