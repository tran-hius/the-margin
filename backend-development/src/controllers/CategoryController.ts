import { Request, Response } from 'express';
import {
  ICreateCategoryDto,
  IUpdateCategoryDto,
} from '../interfaces/category.interface.js';
import { CategoryService } from '../services/CategoryService.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class CategoryController {
  private readonly categoryService: CategoryService;

  constructor(categoryService: CategoryService) {
    this.categoryService = categoryService;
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
    ApiResponse.created(res, created, 'Category created successfully');
  };

  public updateCategory = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    const dto = req.body as IUpdateCategoryDto;
    const updated = await this.categoryService.updateCategory(id, dto);
    ApiResponse.success(res, updated, 'Category updated successfully');
  };

  public deleteCategory = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    await this.categoryService.deleteCategory(id);
    ApiResponse.success(res, null, 'Category deleted successfully');
  };
}
