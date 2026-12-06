import { Request, Response } from 'express';
import {
  CommentBulkAction,
  CommentStatus,
  IAdminReplyCommentDto,
  ICommentQueryFilter,
  ICreateCommentDto,
} from '../interfaces/comment.interface.js';
import { CommentService } from '../services/CommentService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getRequestIp } from '../utils/requestIp.js';

export class CommentController {
  private readonly commentService: CommentService;

  constructor(commentService: CommentService) {
    this.commentService = commentService;
  }

  public getPostComments = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const postId = Number(req.params.id);
    const comments =
      await this.commentService.getApprovedCommentsForPost(postId);
    ApiResponse.success(res, comments, 'Post comments retrieved successfully');
  };

  public submitPostComment = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const postId = Number(req.params.id);
    const dto = req.body as ICreateCommentDto;
    const clientIp = getRequestIp(req);
    const userAgent =
      typeof req.headers['user-agent'] === 'string'
        ? req.headers['user-agent']
        : null;

    const created = await this.commentService.submitPublicComment(
      postId,
      dto,
      clientIp,
      userAgent,
    );
    ApiResponse.created(
      res,
      created,
      'Comment submitted and queued for editorial review',
    );
  };

  public getAllCommentsForAdmin = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const filter: ICommentQueryFilter = {
      page: Number(req.query.page) || 1,
      limit: Math.min(Number(req.query.limit) || 20, 100),
      status: req.query.status as CommentStatus | undefined,
      postId: req.query.postId ? Number(req.query.postId) : undefined,
      search: req.query.search as string | undefined,
    };

    const { result, counts } =
      await this.commentService.getAllCommentsForAdmin(filter);
    ApiResponse.success(
      res,
      result.items,
      'Comments retrieved successfully',
      200,
      {
        pagination: result.pagination,
        counts,
      },
    );
  };

  public updateCommentStatus = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    const { status } = req.body as { status: CommentStatus };
    const updated = await this.commentService.updateCommentStatus(id, status, {
      adminId: req.admin?.id ?? null,
      adminEmail: req.admin?.email ?? null,
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, updated, 'Comment status updated successfully');
  };

  public replyAsAdmin = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const dto = req.body as IAdminReplyCommentDto;
    const reply = await this.commentService.replyAsAdmin(id, dto, {
      adminId: req.admin?.id ?? null,
      adminEmail: req.admin?.email ?? null,
      ipAddress: getRequestIp(req),
    });
    ApiResponse.created(res, reply, 'Author reply published successfully');
  };

  public bulkModerate = async (req: Request, res: Response): Promise<void> => {
    const { ids, action } = req.body as {
      ids: number[];
      action: CommentBulkAction;
    };
    const result = await this.commentService.bulkModerate(ids, action, {
      adminId: req.admin?.id ?? null,
      adminEmail: req.admin?.email ?? null,
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(
      res,
      result,
      'Bulk comment moderation completed successfully',
    );
  };

  public deleteComment = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    await this.commentService.deleteComment(id, {
      adminId: req.admin?.id ?? null,
      adminEmail: req.admin?.email ?? null,
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, null, 'Comment deleted successfully');
  };
}
