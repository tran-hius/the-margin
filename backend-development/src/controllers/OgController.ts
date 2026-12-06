import { Request, Response } from 'express';
import { OgImageService } from '../services/OgImageService.js';
import { AppError } from '../utils/AppError.js';
import { RequestUtil } from '../utils/RequestUtil.js';

export class OgController {
  constructor(private readonly ogImageService: OgImageService) {}

  /** GET /api/v1/og/:file  (e.g. `my-post.png`, or `default.png`). */
  public getImage = async (req: Request, res: Response): Promise<void> => {
    const file = String(req.params.file ?? '');
    const slug = file.replace(/\.png$/i, '');
    if (!slug || slug.length > 255 || !/^[a-z0-9-]+$/i.test(slug)) {
      throw AppError.notFound('Image not found');
    }

    const host = RequestUtil.resolveHost(req);
    const png =
      slug === 'default'
        ? await this.ogImageService.renderDefault(host)
        : await this.ogImageService.renderPost(slug, host);

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Length', String(png.length));
    res.setHeader(
      'Cache-Control',
      'public, max-age=86400, stale-while-revalidate=604800',
    );
    // OG cards are embedded by third-party sites (Facebook, Slack, ...).
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.status(200).send(png);
  };
}
