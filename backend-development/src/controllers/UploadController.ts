import { Request, Response } from 'express';
import { IImageStorageService } from '../interfaces/upload.interface.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { AppError } from '../utils/AppError.js';

export class UploadController {
  private readonly imageStorageService: IImageStorageService;

  constructor(imageStorageService: IImageStorageService) {
    this.imageStorageService = imageStorageService;
  }

  public uploadImage = async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw AppError.badRequest(
        'Image file is required (multipart/form-data field "image")',
      );
    }

    const folder =
      typeof req.body?.folder === 'string' && req.body.folder.trim().length > 0
        ? req.body.folder.trim()
        : undefined;

    const uploaded = await this.imageStorageService.uploadImage(
      req.file.buffer,
      { folder },
    );

    ApiResponse.created(
      res,
      uploaded,
      'Image uploaded to Cloudinary successfully',
    );
  };

  public deleteImage = async (req: Request, res: Response): Promise<void> => {
    const { publicId } = req.body as { publicId: string };
    const deleted = await this.imageStorageService.deleteImage(publicId);
    if (!deleted) {
      throw AppError.badRequest('Could not delete image from Cloudinary');
    }

    ApiResponse.success(
      res,
      { publicId },
      'Image deleted from Cloudinary successfully',
    );
  };
}
