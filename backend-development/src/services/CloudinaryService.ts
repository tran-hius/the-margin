import { UploadApiErrorResponse, UploadApiResponse } from 'cloudinary';
import { appConfig } from '../config/app.config.js';
import {
  IImageStorageService,
  IUploadedImageResult,
  IUploadImageOptions,
} from '../interfaces/upload.interface.js';
import { AppError } from '../utils/AppError.js';
import { CloudinaryClient } from '../utils/CloudinaryClient.js';
import { logger } from '../utils/Logger.js';

export class CloudinaryService implements IImageStorageService {
  private readonly cloudinaryClient: CloudinaryClient;

  constructor(
    cloudinaryClient: CloudinaryClient = CloudinaryClient.getInstance(),
  ) {
    this.cloudinaryClient = cloudinaryClient;
  }

  public async uploadImage(
    fileBuffer: Buffer,
    options?: IUploadImageOptions,
  ): Promise<IUploadedImageResult> {
    const folder = options?.folder ?? appConfig.cloudinary.folder;
    const sdk = this.cloudinaryClient.getSdk();

    return new Promise<IUploadedImageResult>((resolve, reject) => {
      const uploadStream = sdk.uploader.upload_stream(
        {
          folder,
          public_id: options?.publicId,
          resource_type: 'image',
          overwrite: true,
          transformation: [{ quality: 'auto', fetch_format: 'auto' }],
        },
        (
          error: UploadApiErrorResponse | undefined,
          result: UploadApiResponse | undefined,
        ) => {
          if (error || !result) {
            logger.error({ err: error }, 'Cloudinary image upload failed');
            reject(
              new AppError(
                'Failed to upload image to cloud storage',
                502,
                'CLOUDINARY_UPLOAD_ERROR',
              ),
            );
            return;
          }

          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            bytes: result.bytes,
          });
        },
      );

      uploadStream.end(fileBuffer);
    });
  }

  public async deleteImage(publicId: string): Promise<boolean> {
    if (!publicId) {
      return false;
    }

    try {
      const sdk = this.cloudinaryClient.getSdk();
      const response = (await sdk.uploader.destroy(publicId, {
        resource_type: 'image',
      })) as { result?: string };

      return response.result === 'ok' || response.result === 'not found';
    } catch (error) {
      logger.warn(
        { err: error, publicId },
        'Failed to delete image from Cloudinary',
      );
      return false;
    }
  }
}
