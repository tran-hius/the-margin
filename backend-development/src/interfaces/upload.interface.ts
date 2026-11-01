export interface IUploadedImageResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export interface IMediaAssetProps {
  id: string;
  publicId: string;
  name: string;
  url: string;
  size: string;
  dimensions: string;
  mimeType: string;
  bytes: number;
  width: number;
  height: number;
  createdAt: Date;
}

export interface ICreateMediaAssetDto {
  publicId?: string;
  name: string;
  url: string;
  size?: string;
  dimensions?: string;
  mimeType?: string;
  bytes?: number;
  width?: number;
  height?: number;
}

export interface IUploadImageOptions {
  folder?: string;
  publicId?: string;
}

export interface IImageStorageService {
  uploadImage(
    fileBuffer: Buffer,
    options?: IUploadImageOptions,
  ): Promise<IUploadedImageResult>;
  deleteImage(publicId: string): Promise<boolean>;
}
