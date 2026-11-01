import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

export class CloudinaryClient {
  private static instance: CloudinaryClient | null = null;

  private constructor() {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
  }

  public static getInstance(): CloudinaryClient {
    if (!CloudinaryClient.instance) {
      CloudinaryClient.instance = new CloudinaryClient();
    }
    return CloudinaryClient.instance;
  }

  public getSdk(): typeof cloudinary {
    return cloudinary;
  }
}
