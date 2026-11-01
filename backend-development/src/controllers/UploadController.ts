import { Request, Response } from 'express';
import {
  ICreateMediaAssetDto,
  IImageStorageService,
} from '../interfaces/upload.interface.js';
import { MediaRepository } from '../repositories/MediaRepository.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { AppError } from '../utils/AppError.js';

export class UploadController {
  private readonly imageStorageService: IImageStorageService;
  private readonly mediaRepository: MediaRepository;

  constructor(
    imageStorageService: IImageStorageService,
    mediaRepository: MediaRepository = new MediaRepository(),
  ) {
    this.imageStorageService = imageStorageService;
    this.mediaRepository = mediaRepository;
  }

  public getMediaAssets = async (
    _req: Request,
    res: Response,
  ): Promise<void> => {
    const assets = await this.mediaRepository.findAll();
    ApiResponse.success(res, assets, 'Media assets retrieved successfully');
  };

  public createMediaAssetFromUrl = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const dto = req.body as ICreateMediaAssetDto;
    const created = await this.mediaRepository.create(dto);
    ApiResponse.created(res, created, 'Media asset saved successfully');
  };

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
    const customName =
      typeof req.body?.name === 'string' && req.body.name.trim().length > 0
        ? req.body.name.trim()
        : req.file.originalname;

    const uploaded = await this.imageStorageService.uploadImage(
      req.file.buffer,
      { folder },
    );

    const sizeKb = `${(uploaded.bytes / 1024).toFixed(1)} KB`;
    const dimensions = `${uploaded.width} × ${uploaded.height}`;
    const mimeType = req.file.mimetype || `image/${uploaded.format}`;

    await this.mediaRepository.create({
      publicId: uploaded.publicId,
      name: customName,
      url: uploaded.url,
      size: sizeKb,
      dimensions,
      mimeType,
      bytes: uploaded.bytes,
      width: uploaded.width,
      height: uploaded.height,
    });

    ApiResponse.created(
      res,
      uploaded,
      'Image uploaded to Cloudinary successfully',
    );
  };

  public deleteImage = async (req: Request, res: Response): Promise<void> => {
    const { publicId } = req.body as { publicId: string };
    await this.mediaRepository.deleteByPublicId(publicId);

    if (publicId.includes('/')) {
      await this.imageStorageService.deleteImage(publicId).catch(() => false);
    }

    ApiResponse.success(
      res,
      { publicId },
      'Image deleted from Cloudinary successfully',
    );
  };
}
