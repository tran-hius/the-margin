import { Request, Response } from 'express';
import { ICreateTagDto, IUpdateTagDto } from '../interfaces/tag.interface.js';
import { AuditLogService } from '../services/AuditLogService.js';
import { TagService } from '../services/TagService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getRequestIp } from '../utils/requestIp.js';

export class TagController {
  private readonly tagService: TagService;
  private readonly auditLogService: AuditLogService;

  constructor(
    tagService: TagService,
    auditLogService: AuditLogService = new AuditLogService(),
  ) {
    this.tagService = tagService;
    this.auditLogService = auditLogService;
  }

  public getTags = async (_req: Request, res: Response): Promise<void> => {
    const tags = await this.tagService.getAllTags();
    ApiResponse.success(res, tags, 'Tags retrieved successfully');
  };

  public createTag = async (req: Request, res: Response): Promise<void> => {
    const dto = req.body as ICreateTagDto;
    const created = await this.tagService.createTag(dto);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'tag.created',
      entityType: 'tag',
      entityId: created.id,
      metadata: { name: created.name, slug: created.slug },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.created(res, created, 'Tag created successfully');
  };

  public updateTag = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const dto = req.body as IUpdateTagDto;
    const updated = await this.tagService.updateTag(id, dto);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'tag.updated',
      entityType: 'tag',
      entityId: updated.id,
      metadata: { name: updated.name, slug: updated.slug },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, updated, 'Tag updated successfully');
  };

  public deleteTag = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    await this.tagService.deleteTag(id);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'tag.deleted',
      entityType: 'tag',
      entityId: id,
      metadata: null,
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, null, 'Tag deleted successfully');
  };
}
