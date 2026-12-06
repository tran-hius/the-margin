export type PostStatus = 'published' | 'draft' | 'scheduled' | 'archived';

export interface Author {
  name: string;
  role: string;
  avatar: string;
  bio: string;
}

export interface SeoMeta {
  metaTitle: string;
  metaDescription: string;
  canonicalUrl?: string;
}

export interface PostRevision {
  id: number;
  postId: number;
  title: string;
  excerpt: string | null;
  content: string;
  createdAt: string;
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  content: string; // Markdown / formatted text
  coverImage: string;
  coverCaption?: string;
  categoryId: string;
  tags: string[];
  author: Author;
  status: PostStatus;
  publishedAt: string; // ISO date string
  scheduledAt?: string; // ISO date string
  updatedAt: string;
  readingTime: string;
  views: number;
  featured: boolean;
  seriesName?: string;
  seriesOrder?: number;
  seo: SeoMeta;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
}

export type CommentStatus = 'approved' | 'pending' | 'rejected';

export interface Comment {
  id: string;
  postId: string;
  authorName: string;
  authorEmail: string;
  authorAvatar?: string;
  content: string;
  createdAt: string;
  status: CommentStatus;
}

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  size: string;
  dimensions: string;
  mimeType: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  type: 'post_created' | 'post_published' | 'post_updated' | 'comment_added' | 'category_created' | 'settings_updated';
  title: string;
  description: string;
  timestamp: string;
  link?: string;
}

export interface AboutConviction {
  title: string;
  description: string;
}

export interface AboutSkillGroup {
  category: string;
  items: string[];
}

export interface AboutBookItem {
  title: string;
  author: string;
  year: string;
  note: string;
}

export interface AboutProfile {
  subtitle: string;
  philosophyTitle: string;
  philosophyContent: string;
  backgroundTitle: string;
  backgroundContent: string;
  convictionsTitle: string;
  convictions: AboutConviction[];
  skills: AboutSkillGroup[];
  readingList: AboutBookItem[];
}

export interface BlogSettings {
  blogName: string;
  blogTagline: string;
  description: string;
  authorName: string;
  authorRole: string;
  authorBio: string;
  authorAvatar: string;
  authorLocation: string;
  newsletterHeadline: string;
  newsletterDescription: string;
  socialLinks: {
    github: string;
    twitter: string;
    linkedin: string;
    substack: string;
    rss: string;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    ogImage: string;
  };
  about: AboutProfile;
}
