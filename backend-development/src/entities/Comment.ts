import {
  CommentStatus,
  ICommentProps,
  IPublicCommentProps,
} from '../interfaces/comment.interface.js';

export class Comment {
  public readonly id: number;
  public readonly postId: number;
  public readonly parentId: number | null;
  public readonly authorName: string;
  public readonly authorEmail: string;
  public readonly authorAvatar: string | null;
  public readonly content: string;
  public readonly status: CommentStatus;
  public readonly isAdminReply: boolean;
  public readonly ipHash: string | null;
  public readonly userAgent: string | null;
  public readonly postTitle?: string;
  public readonly postSlug?: string;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: ICommentProps) {
    this.id = props.id;
    this.postId = props.postId;
    this.parentId = props.parentId ?? null;
    this.authorName = props.authorName;
    this.authorEmail = props.authorEmail;
    this.authorAvatar = props.authorAvatar ?? null;
    this.content = props.content;
    this.status = props.status;
    this.isAdminReply = Boolean(props.isAdminReply);
    this.ipHash = props.ipHash ?? null;
    this.userAgent = props.userAgent ?? null;
    this.postTitle = props.postTitle;
    this.postSlug = props.postSlug;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public toPublicJSON(replies: IPublicCommentProps[] = []): IPublicCommentProps {
    return {
      id: this.id,
      postId: this.postId,
      parentId: this.parentId,
      authorName: this.authorName,
      authorAvatar: this.authorAvatar,
      content: this.content,
      status: this.status,
      isAdminReply: this.isAdminReply,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      replies,
    };
  }

  public toAdminJSON(): ICommentProps {
    return {
      id: this.id,
      postId: this.postId,
      parentId: this.parentId,
      authorName: this.authorName,
      authorEmail: this.authorEmail,
      authorAvatar: this.authorAvatar,
      content: this.content,
      status: this.status,
      isAdminReply: this.isAdminReply,
      postTitle: this.postTitle,
      postSlug: this.postSlug,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
