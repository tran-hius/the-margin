import { Request, Response } from 'express';
import { PostService } from '../services/PostService.js';
import { SettingsService } from '../services/SettingsService.js';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export class SyndicationController {
  private readonly postService: PostService;
  private readonly settingsService: SettingsService;

  constructor(postService: PostService, settingsService: SettingsService) {
    this.postService = postService;
    this.settingsService = settingsService;
  }

  private resolveBaseUrl(req: Request): string {
    const protocol =
      (req.headers['x-forwarded-proto'] as string | undefined)
        ?.split(',')[0]
        ?.trim() ||
      req.protocol ||
      'http';
    const host =
      (req.headers['x-forwarded-host'] as string | undefined)
        ?.split(',')[0]
        ?.trim() ||
      req.get('host') ||
      'localhost';
    return `${protocol}://${host}`;
  }

  public getRssFeed = async (req: Request, res: Response): Promise<void> => {
    const baseUrl = this.resolveBaseUrl(req);
    const [settings, postsResult] = await Promise.all([
      this.settingsService.getSettings(),
      this.postService.getPublishedPosts({ page: 1, limit: 50 }),
    ]);

    const itemsXml = postsResult.items
      .map((post) => {
        const postUrl = `${baseUrl}/blog/${encodeURIComponent(post.slug)}`;
        const pubDate = new Date(
          post.publishedAt ?? post.createdAt,
        ).toUTCString();
        const categoriesXml = (post.categories ?? [])
          .map((cat) => `<category>${escapeXml(cat.name)}</category>`)
          .join('');
        return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(postUrl)}</link>
      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>
      <pubDate>${pubDate}</pubDate>
      <author>${escapeXml(settings.authorName)}</author>
      <description>${escapeXml(post.excerpt || '')}</description>
      ${categoriesXml}
    </item>`;
      })
      .join('\n');

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(settings.blogName)}</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(settings.description)}</description>
    <language>vi-vn</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.status(200).send(rssXml);
  };

  public getSitemap = async (req: Request, res: Response): Promise<void> => {
    const baseUrl = this.resolveBaseUrl(req);
    const postsResult = await this.postService.getPublishedPosts({
      page: 1,
      limit: 100,
    });

    const staticRoutes = [
      { path: '/', changefreq: 'daily', priority: '1.0' },
      { path: '/blog', changefreq: 'daily', priority: '0.9' },
      { path: '/about', changefreq: 'weekly', priority: '0.8' },
    ];

    const staticUrlsXml = staticRoutes
      .map(
        (route) => `  <url>
    <loc>${escapeXml(`${baseUrl}${route.path}`)}</loc>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`,
      )
      .join('\n');

    const articleUrlsXml = postsResult.items
      .map((post) => {
        const lastmod = new Date(
          post.updatedAt ?? post.publishedAt ?? post.createdAt,
        ).toISOString();
        return `  <url>
    <loc>${escapeXml(`${baseUrl}/blog/${encodeURIComponent(post.slug)}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${post.isFeatured ? '0.9' : '0.8'}</priority>
  </url>`;
      })
      .join('\n');

    const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticUrlsXml}
${articleUrlsXml}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.status(200).send(sitemapXml);
  };
}
