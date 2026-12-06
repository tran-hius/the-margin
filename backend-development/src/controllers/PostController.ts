import { Request, Response } from 'express';
import {
  ICreatePostDto,
  IUpdatePostDto,
} from '../interfaces/post.interface.js';
import { AuditLogService } from '../services/AuditLogService.js';
import { PostService } from '../services/PostService.js';
import {
  PostQueryFilter,
  PostSortField,
  PostStatus,
  SortOrder,
} from '../types/post.types.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getRequestIp } from '../utils/requestIp.js';

export class PostController {
  private readonly postService: PostService;
  private readonly auditLogService: AuditLogService;

  constructor(
    postService: PostService,
    auditLogService: AuditLogService = new AuditLogService(),
  ) {
    this.postService = postService;
    this.auditLogService = auditLogService;
  }

  private parseQueryFilter(req: Request): PostQueryFilter {
    return {
      page: Number(req.query.page) || 1,
      limit: Math.min(Number(req.query.limit) || 10, 100),
      status: req.query.status as PostStatus | undefined,
      search: req.query.search as string | undefined,
      categorySlug: req.query.categorySlug as string | undefined,
      categoryId: req.query.categoryId
        ? Number(req.query.categoryId)
        : undefined,
      tagSlug: req.query.tagSlug as string | undefined,
      tagId: req.query.tagId ? Number(req.query.tagId) : undefined,
      sortBy: req.query.sortBy as PostSortField | undefined,
      sortOrder: req.query.sortOrder as SortOrder | undefined,
    };
  }

  public getPublishedPosts = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const filter = this.parseQueryFilter(req);
    const result = await this.postService.getPublishedPosts(filter);
    ApiResponse.success(
      res,
      result.items,
      'Published posts retrieved successfully',
      200,
      { pagination: result.pagination },
    );
  };

  public getPublishedPostBySlug = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const slug = String(req.params.slug);
    const post = await this.postService.getPublishedPostBySlug(slug);
    ApiResponse.success(res, post, 'Post retrieved successfully');
  };

  public getAllPostsForAdmin = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const filter = this.parseQueryFilter(req);
    const result = await this.postService.getAllPostsForAdmin(filter);
    ApiResponse.success(
      res,
      result.items,
      'All posts retrieved successfully',
      200,
      { pagination: result.pagination },
    );
  };

  public getPostByIdForAdmin = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    const post = await this.postService.getPostByIdForAdmin(id);
    ApiResponse.success(res, post, 'Post retrieved successfully');
  };

  public getPostRevisions = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    const revisions = await this.postService.getPostRevisions(id);
    ApiResponse.success(
      res,
      revisions,
      'Post revisions retrieved successfully',
    );
  };

  public createPostRevision = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    const { title, excerpt, content } = req.body as {
      title: string;
      excerpt?: string | null;
      content: string;
    };
    const revision = await this.postService.createPostRevision(id, {
      title,
      excerpt,
      content,
    });
    ApiResponse.created(res, revision, 'Post revision saved successfully');
  };

  public createPost = async (req: Request, res: Response): Promise<void> => {
    const dto = req.body as ICreatePostDto;
    if (req.file) {
      dto.coverImageBuffer = req.file.buffer;
    }
    const created = await this.postService.createPost(dto);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action:
        created.status === 'PUBLISHED' ? 'post.published' : 'post.created',
      entityType: 'post',
      entityId: created.id,
      metadata: { title: created.title, slug: created.slug },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.created(res, created, 'Post created successfully');
  };

  public updatePost = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const dto = req.body as IUpdatePostDto;
    if (req.file) {
      dto.coverImageBuffer = req.file.buffer;
    }
    const updated = await this.postService.updatePost(id, dto);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'post.updated',
      entityType: 'post',
      entityId: updated.id,
      metadata: { title: updated.title, slug: updated.slug },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, updated, 'Post updated successfully');
  };

  public publishPost = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const published = await this.postService.publishPost(id);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'post.published',
      entityType: 'post',
      entityId: published.id,
      metadata: { title: published.title, slug: published.slug },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, published, 'Post published successfully');
  };

  public unpublishPost = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const unpublished = await this.postService.unpublishPost(id);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'post.unpublished',
      entityType: 'post',
      entityId: unpublished.id,
      metadata: { title: unpublished.title, slug: unpublished.slug },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, unpublished, 'Post unpublished successfully');
  };

  public deletePost = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const existing = await this.postService.getPostByIdForAdmin(id);
    await this.postService.deletePost(id);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'post.deleted',
      entityType: 'post',
      entityId: id,
      metadata: { title: existing.title, slug: existing.slug },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, null, 'Post deleted successfully');
  };

  public createPreviewToken = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    const preview = await this.postService.createPreviewToken(id);
    ApiResponse.created(res, preview, 'Draft preview link created');
  };

  public getPostByPreviewToken = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const token = String(req.params.token);
    const post = await this.postService.getPostByPreviewToken(token);
    ApiResponse.success(res, post, 'Draft preview retrieved successfully');
  };
}
