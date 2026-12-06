export type CommentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SPAM';

export interface ICommentProps {
  id: number;
  postId: number;
  parentId: number | null;
  authorName: string;
  authorEmail: string;
  authorAvatar: string | null;
  content: string;
  status: CommentStatus;
  isAdminReply: boolean;
  ipHash?: string | null;
  userAgent?: string | null;
  postTitle?: string;
  postSlug?: string;
  createdAt: Date;
  updatedAt: Date;
  replies?: IPublicCommentProps[];
}

export interface IPublicCommentProps {
  id: number;
  postId: number;
  parentId: number | null;
  authorName: string;
  authorAvatar: string | null;
  content: string;
  status: CommentStatus;
  isAdminReply: boolean;
  createdAt: Date;
  updatedAt: Date;
  replies: IPublicCommentProps[];
}

export interface ICreateCommentDto {
  parentId?: number | null;
  authorName: string;
  authorEmail: string;
  authorAvatar?: string | null;
  content: string;
  website?: string;
}

export interface IAdminReplyCommentDto {
  content: string;
  authorName?: string;
  authorAvatar?: string | null;
}

export interface ICommentQueryFilter {
  page: number;
  limit: number;
  status?: CommentStatus;
  postId?: number;
  search?: string;
}

export interface ICommentStatusCounts {
  total: number;
  PENDING: number;
  APPROVED: number;
  REJECTED: number;
  SPAM: number;
}

export type CommentBulkAction = 'APPROVE' | 'REJECT' | 'SPAM' | 'DELETE';
