import { Comment } from '../../entities/Comment.js';
import {
  CommentStatus,
  ICommentQueryFilter,
  ICommentStatusCounts,
} from '../../interfaces/comment.interface.js';
import { PaginatedResult } from '../../types/api.types.js';

export interface ICommentCreatePersistence {
  postId: number;
  parentId: number | null;
  authorName: string;
  authorEmail: string;
  authorAvatar: string | null;
  content: string;
  status: CommentStatus;
  isAdminReply: boolean;
  ipHash: string | null;
  userAgent: string | null;
}

export interface ICommentRepository {
  findApprovedByPostId(postId: number): Promise<Comment[]>;
  findMany(filter: ICommentQueryFilter): Promise<PaginatedResult<Comment>>;
  countByStatus(): Promise<ICommentStatusCounts>;
  findById(id: number): Promise<Comment | null>;
  create(data: ICommentCreatePersistence): Promise<Comment>;
  updateStatus(id: number, status: CommentStatus): Promise<Comment | null>;
  bulkUpdateStatus(ids: number[], status: CommentStatus): Promise<number>;
  delete(id: number): Promise<boolean>;
  bulkDelete(ids: number[]): Promise<number>;
}
