export interface IUploadedImageResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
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
