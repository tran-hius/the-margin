import { Request, Response } from 'express';
import {
  ICreateCategoryDto,
  IUpdateCategoryDto,
} from '../interfaces/category.interface.js';
import { AuditLogService } from '../services/AuditLogService.js';
import { CategoryService } from '../services/CategoryService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getRequestIp } from '../utils/requestIp.js';

export class CategoryController {
  private readonly categoryService: CategoryService;
  private readonly auditLogService: AuditLogService;

  constructor(
    categoryService: CategoryService,
    auditLogService: AuditLogService = new AuditLogService(),
  ) {
    this.categoryService = categoryService;
    this.auditLogService = auditLogService;
  }

  public getCategories = async (
    _req: Request,
    res: Response,
  ): Promise<void> => {
    const categories = await this.categoryService.getAllCategories();
    ApiResponse.success(res, categories, 'Categories retrieved successfully');
  };

  public getCategoryById = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    const category = await this.categoryService.getCategoryById(id);
    ApiResponse.success(res, category, 'Category retrieved successfully');
  };

  public createCategory = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const dto = req.body as ICreateCategoryDto;
    const created = await this.categoryService.createCategory(dto);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'category.created',
      entityType: 'category',
      entityId: created.id,
      metadata: { name: created.name, slug: created.slug },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.created(res, created, 'Category created successfully');
  };

  public updateCategory = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    const dto = req.body as IUpdateCategoryDto;
    const updated = await this.categoryService.updateCategory(id, dto);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'category.updated',
      entityType: 'category',
      entityId: updated.id,
      metadata: { name: updated.name, slug: updated.slug },
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, updated, 'Category updated successfully');
  };

  public deleteCategory = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    await this.categoryService.deleteCategory(id);
    await this.auditLogService.log({
      adminId: req.admin?.id ?? null,
      action: 'category.deleted',
      entityType: 'category',
      entityId: id,
      metadata: null,
      ipAddress: getRequestIp(req),
    });
    ApiResponse.success(res, null, 'Category deleted successfully');
  };
}
