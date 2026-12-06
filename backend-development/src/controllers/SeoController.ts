import { Request, Response } from 'express';
import { SeoRepository } from '../repositories/SeoRepository.js';
import { SeoService } from '../services/SeoService.js';
import { SlugUtil } from '../utils/SlugUtil.js';
import { RequestUtil } from '../utils/RequestUtil.js';

export const SITEMAP_POSTS_PER_FILE = 5000;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function urlEntry(
  loc: string,
  options: { lastmod?: Date | null; changefreq?: string; priority?: string },
): string {
  return [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    options.lastmod
      ? `    <lastmod>${options.lastmod.toISOString()}</lastmod>`
      : '',
    options.changefreq
      ? `    <changefreq>${options.changefreq}</changefreq>`
      : '',
    options.priority ? `    <priority>${options.priority}</priority>` : '',
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n');
}

function sendXml(res: Response, xml: string): void {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=600');
  res.status(200).send(xml);
}

export class SeoController {
  constructor(
    private readonly seoService: SeoService,
    private readonly seoRepository: SeoRepository,
  ) {}

  /** Crawler-facing HTML for a public SPA route (see nginx prerender rules). */
  public render = async (req: Request, res: Response): Promise<void> => {
    const headerPath = req.headers['x-prerender-path'];
    const rawPath =
      (Array.isArray(headerPath) ? headerPath[0] : headerPath) ||
      (typeof req.query.path === 'string' ? req.query.path : '/');
    const path = SeoService.normalizePath(rawPath);
    const page = await this.seoService.render(
      path,
      RequestUtil.resolveBaseUrl(req),
    );
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('Vary', 'User-Agent');
    res.status(page.status).send(page.html);
  };

  public getRobots = async (req: Request, res: Response): Promise<void> => {
    const baseUrl = RequestUtil.resolveBaseUrl(req);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Allow: /api/v1/og/',
      'Disallow: /admin',
      'Disallow: /api/',
      'Disallow: /search',
      'Disallow: /reading-list',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.status(200).send(body);
  };

  public getSitemapIndex = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const baseUrl = RequestUtil.resolveBaseUrl(req);
    const [total, latest] = await Promise.all([
      this.seoRepository.countPublishedPosts(),
      this.seoRepository.findLatestPublishedUpdate(),
    ]);
    const files = Math.max(1, Math.ceil(total / SITEMAP_POSTS_PER_FILE));
    const lastmod = latest
      ? `\n    <lastmod>${latest.toISOString()}</lastmod>`
      : '';
    const entries = [`${baseUrl}/sitemap-pages.xml`];
    for (let i = 1; i <= files; i++) {
      entries.push(`${baseUrl}/sitemap-posts-${i}.xml`);
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (loc) =>
      `  <sitemap>\n    <loc>${escapeXml(loc)}</loc>${lastmod}\n  </sitemap>`,
  )
  .join('\n')}
</sitemapindex>`;
    sendXml(res, xml);
  };

  public getPagesSitemap = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const baseUrl = RequestUtil.resolveBaseUrl(req);
    const [latest, categories, tags, series] = await Promise.all([
      this.seoRepository.findLatestPublishedUpdate(),
      this.seoRepository.findCategoriesWithPosts(),
      this.seoRepository.findTagsWithPosts(),
      this.seoRepository.findSeries(),
    ]);

    const entries: string[] = [
      urlEntry(`${baseUrl}/`, {
        lastmod: latest,
        changefreq: 'daily',
        priority: '1.0',
      }),
      urlEntry(`${baseUrl}/blog`, {
        lastmod: latest,
        changefreq: 'daily',
        priority: '0.9',
      }),
      urlEntry(`${baseUrl}/archive`, {
        lastmod: latest,
        changefreq: 'weekly',
        priority: '0.6',
      }),
      urlEntry(`${baseUrl}/series`, { changefreq: 'weekly', priority: '0.6' }),
      urlEntry(`${baseUrl}/about`, { changefreq: 'monthly', priority: '0.7' }),
    ];
    for (const category of categories) {
      entries.push(
        urlEntry(`${baseUrl}/categories/${encodeURIComponent(category.slug)}`, {
          lastmod: category.lastModified,
          changefreq: 'weekly',
          priority: '0.6',
        }),
      );
    }
    for (const tag of tags) {
      entries.push(
        urlEntry(`${baseUrl}/tags/${encodeURIComponent(tag.slug)}`, {
          lastmod: tag.lastModified,
          changefreq: 'weekly',
          priority: '0.5',
        }),
      );
    }
    const seenSeries = new Set<string>();
    for (const item of series) {
      const slug = SlugUtil.generate(item.name);
      if (!slug || seenSeries.has(slug)) continue;
      seenSeries.add(slug);
      entries.push(
        urlEntry(`${baseUrl}/series/${encodeURIComponent(slug)}`, {
          lastmod: item.lastModified,
          changefreq: 'weekly',
          priority: '0.6',
        }),
      );
    }

    sendXml(
      res,
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`,
    );
  };

  public getPostsSitemap = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const baseUrl = RequestUtil.resolveBaseUrl(req);
    const page = Math.max(1, Number(req.params.page ?? 1) || 1);
    const posts = await this.seoRepository.findPublishedPostsPage(
      (page - 1) * SITEMAP_POSTS_PER_FILE,
      SITEMAP_POSTS_PER_FILE,
    );
    if (posts.length === 0 && page > 1) {
      res.status(404).type('text/plain').send('Sitemap not found');
      return;
    }
    const entries = posts.map((post) =>
      urlEntry(`${baseUrl}/blog/${encodeURIComponent(post.slug)}`, {
        lastmod: post.lastModified,
        changefreq: 'weekly',
        priority: post.isFeatured ? '0.9' : '0.8',
      }),
    );
    sendXml(
      res,
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>`,
    );
  };
}
