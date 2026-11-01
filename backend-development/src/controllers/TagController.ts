import { Request, Response } from 'express';
import { ICreateTagDto, IUpdateTagDto } from '../interfaces/tag.interface.js';
import { TagService } from '../services/TagService.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class TagController {
  private readonly tagService: TagService;

  constructor(tagService: TagService) {
    this.tagService = tagService;
  }

  public getTags = async (_req: Request, res: Response): Promise<void> => {
    const tags = await this.tagService.getAllTags();
    ApiResponse.success(res, tags, 'Tags retrieved successfully');
  };

  public createTag = async (req: Request, res: Response): Promise<void> => {
    const dto = req.body as ICreateTagDto;
    const created = await this.tagService.createTag(dto);
    ApiResponse.created(res, created, 'Tag created successfully');
  };

  public updateTag = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const dto = req.body as IUpdateTagDto;
    const updated = await this.tagService.updateTag(id, dto);
    ApiResponse.success(res, updated, 'Tag updated successfully');
  };

  public deleteTag = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    await this.tagService.deleteTag(id);
    ApiResponse.success(res, null, 'Tag deleted successfully');
  };
}
