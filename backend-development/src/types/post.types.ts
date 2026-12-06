export type PostStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'ARCHIVED';

export type PostSortField = 'created_at' | 'published_at' | 'title' | 'views_count';
export type SortOrder = 'ASC' | 'DESC';

export interface PostQueryFilter {
  page: number;
  limit: number;
  status?: PostStatus;
  search?: string;
  categorySlug?: string;
  categoryId?: number;
  tagSlug?: string;
  tagId?: number;
  sortBy?: PostSortField;
  sortOrder?: SortOrder;
}
