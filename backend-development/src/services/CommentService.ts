import crypto from 'node:crypto';
import {
  CommentBulkAction,
  CommentStatus,
  IAdminReplyCommentDto,
  ICommentProps,
  ICommentQueryFilter,
  ICommentStatusCounts,
  ICreateCommentDto,
  IPublicCommentProps,
} from '../interfaces/comment.interface.js';
import { RedisClient } from '../redis/RedisClient.js';
import { ICommentRepository } from '../repositories/interfaces/ICommentRepository.js';
import { IPostRepository } from '../repositories/interfaces/IPostRepository.js';
import { PaginatedResult } from '../types/api.types.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/Logger.js';
import { AuditLogService } from './AuditLogService.js';

const COMMENT_RATE_LIMIT_WINDOW_SECONDS = 600; // 10 minutes
const COMMENT_RATE_LIMIT_MAX = 5;
const ATOMIC_RATE_LIMIT_LUA = `
  local current = redis.call('INCR', KEYS[1])
  if current == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
  end
  return current
`;

export interface IAuditActor {
  adminId?: number | null;
  adminEmail?: string | null;
  ipAddress?: string | null;
}

export class CommentService {
  private readonly commentRepository: ICommentRepository;
  private readonly postRepository: IPostRepository;
  private readonly auditLogService: AuditLogService;
  private readonly redisClient: RedisClient;

  constructor(
    commentRepository: ICommentRepository,
    postRepository: IPostRepository,
    auditLogService: AuditLogService = new AuditLogService(),
    redisClient: RedisClient = RedisClient.getInstance(),
  ) {
    this.commentRepository = commentRepository;
    this.postRepository = postRepository;
    this.auditLogService = auditLogService;
    this.redisClient = redisClient;
  }

  private hashIp(ip: string | null | undefined): string | null {
    if (!ip) return null;
    return crypto.createHash('sha256').update(ip).digest('hex');
  }

  private async enforceCommentRateLimit(ipHash: string | null): Promise<void> {
    if (!ipHash) return;
    const key = `ratelimit:comment:${ipHash}`;
    try {
      const client = this.redisClient.getClient();
      const count = Number(
        await client.eval(
          ATOMIC_RATE_LIMIT_LUA,
          1,
          key,
          COMMENT_RATE_LIMIT_WINDOW_SECONDS,
        ),
      );
      if (count > COMMENT_RATE_LIMIT_MAX) {
        throw AppError.tooManyRequests(
          'You are commenting too quickly. Please wait a few minutes and try again.',
        );
      }
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      logger.warn({ err: error }, 'Redis comment rate-limit check failed');
    }
  }

  public async getApprovedCommentsForPost(
    postId: number,
  ): Promise<IPublicCommentProps[]> {
    const post = await this.postRepository.findById(postId);
    if (!post || !post.isPublished()) {
      throw AppError.notFound('Post not found');
    }

    const flat = await this.commentRepository.findApprovedByPostId(postId);
    const nodeMap = new Map<number, IPublicCommentProps>();
    const roots: IPublicCommentProps[] = [];

    for (const comment of flat) {
      nodeMap.set(comment.id, comment.toPublicJSON([]));
    }

    for (const comment of flat) {
      const node = nodeMap.get(comment.id)!;
      if (comment.parentId && nodeMap.has(comment.parentId)) {
        nodeMap.get(comment.parentId)!.replies.push(node);
      } else {
        roots.push(node);
      }
    }

    return roots;
  }

  public async submitPublicComment(
    postId: number,
    dto: ICreateCommentDto,
    clientIp?: string | null,
    userAgent?: string | null,
  ): Promise<IPublicCommentProps> {
    const post = await this.postRepository.findById(postId);
    if (!post || !post.isPublished()) {
      throw AppError.notFound('Post not found');
    }

    const ipHash = this.hashIp(clientIp);
    await this.enforceCommentRateLimit(ipHash);

    let parentId: number | null = dto.parentId ?? null;
    if (parentId !== null) {
      const parent = await this.commentRepository.findById(parentId);
      if (!parent || parent.postId !== postId || parent.status !== 'APPROVED') {
        throw AppError.badRequest('Parent comment is invalid or unavailable');
      }
      // Keep threading to 2 levels cleanly if replying to a reply
      if (parent.parentId !== null) {
        parentId = parent.parentId;
      }
    }

    const isHoneypotTriggered = Boolean(dto.website && dto.website.trim().length > 0);
    const initialStatus: CommentStatus = isHoneypotTriggered ? 'SPAM' : 'PENDING';

    const created = await this.commentRepository.create({
      postId,
      parentId,
      authorName: dto.authorName.trim(),
      authorEmail: dto.authorEmail.trim().toLowerCase(),
      authorAvatar: dto.authorAvatar ?? null,
      content: dto.content.trim(),
      status: initialStatus,
      isAdminReply: false,
      ipHash,
      userAgent: userAgent ? userAgent.slice(0, 500) : null,
    });

    if (!isHoneypotTriggered) {
      await this.auditLogService.log({
        adminId: null,
        action: 'comment.submitted',
        entityType: 'comment',
        entityId: created.id,
        metadata: {
          postId,
          postTitle: post.title,
          authorName: created.authorName,
        },
        ipAddress: null,
      });
    }

    return created.toPublicJSON([]);
  }

  public async getAllCommentsForAdmin(filter: ICommentQueryFilter): Promise<{
    result: PaginatedResult<ICommentProps>;
    counts: ICommentStatusCounts;
  }> {
    const [result, counts] = await Promise.all([
      this.commentRepository.findMany(filter),
      this.commentRepository.countByStatus(),
    ]);

    return {
      result: {
        items: result.items.map((c) => c.toAdminJSON()),
        pagination: result.pagination,
      },
      counts,
    };
  }

  public async updateCommentStatus(
    id: number,
    status: CommentStatus,
    actor: IAuditActor,
  ): Promise<ICommentProps> {
    const existing = await this.commentRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Comment not found');
    }

    const updated = await this.commentRepository.updateStatus(id, status);
    if (!updated) {
      throw AppError.notFound('Comment not found');
    }

    await this.auditLogService.log({
      adminId: actor.adminId ?? null,
      action: 'comment.status_updated',
      entityType: 'comment',
      entityId: id,
      metadata: {
        fromStatus: existing.status,
        toStatus: status,
        authorName: existing.authorName,
        postId: existing.postId,
      },
      ipAddress: actor.ipAddress ?? null,
    });

    return updated.toAdminJSON();
  }

  public async replyAsAdmin(
    parentId: number,
    dto: IAdminReplyCommentDto,
    actor: IAuditActor,
  ): Promise<ICommentProps> {
    const parent = await this.commentRepository.findById(parentId);
    if (!parent) {
      throw AppError.notFound('Parent comment not found');
    }

    // Auto-approve parent if admin is replying to a pending comment
    if (parent.status === 'PENDING') {
      await this.commentRepository.updateStatus(parent.id, 'APPROVED');
    }

    const rootParentId = parent.parentId ?? parent.id;
    const created = await this.commentRepository.create({
      postId: parent.postId,
      parentId: rootParentId,
      authorName: dto.authorName?.trim() || 'Author',
      authorEmail: actor.adminEmail || 'admin@themargin.editorial',
      authorAvatar: dto.authorAvatar ?? null,
      content: dto.content.trim(),
      status: 'APPROVED',
      isAdminReply: true,
      ipHash: this.hashIp(actor.ipAddress),
      userAgent: null,
    });

    await this.auditLogService.log({
      adminId: actor.adminId ?? null,
      action: 'comment.admin_replied',
      entityType: 'comment',
      entityId: created.id,
      metadata: {
        parentId: rootParentId,
        postId: parent.postId,
        repliedTo: parent.authorName,
      },
      ipAddress: actor.ipAddress ?? null,
    });

    return created.toAdminJSON();
  }

  public async bulkModerate(
    ids: number[],
    action: CommentBulkAction,
    actor: IAuditActor,
  ): Promise<{ affected: number }> {
    const uniqueIds = [...new Set(ids)];
    let affected = 0;

    if (action === 'DELETE') {
      affected = await this.commentRepository.bulkDelete(uniqueIds);
    } else {
      const statusMap: Record<Exclude<CommentBulkAction, 'DELETE'>, CommentStatus> = {
        APPROVE: 'APPROVED',
        REJECT: 'REJECTED',
        SPAM: 'SPAM',
      };
      affected = await this.commentRepository.bulkUpdateStatus(
        uniqueIds,
        statusMap[action],
      );
    }

    await this.auditLogService.log({
      adminId: actor.adminId ?? null,
      action: `comment.bulk_${action.toLowerCase()}`,
      entityType: 'comment',
      entityId: null,
      metadata: {
        ids: uniqueIds,
        action,
        affected,
      },
      ipAddress: actor.ipAddress ?? null,
    });

    return { affected };
  }

  public async deleteComment(id: number, actor: IAuditActor): Promise<void> {
    const existing = await this.commentRepository.findById(id);
    if (!existing) {
      throw AppError.notFound('Comment not found');
    }

    await this.commentRepository.delete(id);

    await this.auditLogService.log({
      adminId: actor.adminId ?? null,
      action: 'comment.deleted',
      entityType: 'comment',
      entityId: id,
      metadata: {
        authorName: existing.authorName,
        postId: existing.postId,
      },
      ipAddress: actor.ipAddress ?? null,
    });
  }
}
