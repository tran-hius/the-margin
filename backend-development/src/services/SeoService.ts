import { IPostProps } from '../interfaces/post.interface.js';
import { ISiteSettingsProps } from '../interfaces/settings.interface.js';
import { RedisCache } from '../redis/RedisCache.js';
import { SeoRepository } from '../repositories/SeoRepository.js';
import { AppError } from '../utils/AppError.js';
import { TextUtil } from '../utils/TextUtil.js';
import { DiscoveryService } from './DiscoveryService.js';
import { PostService } from './PostService.js';
import { SettingsService } from './SettingsService.js';

export interface RenderedPage {
  status: number;
  html: string;
}

interface PageMeta {
  status?: number;
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article' | 'profile';
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
  publishedAt?: string | null;
  modifiedAt?: string | null;
  section?: string | null;
  tags?: string[];
  jsonLd: Record<string, unknown>[];
  heading: string;
  /** Pre-escaped HTML for the <main> body. */
  bodyHtml: string;
}

/** Keys live under the post list prefix so post writes invalidate them. */
const CACHE_PREFIX = 'cache:posts:public:seo:';
const CACHE_TTL_SECONDS = 300;

const esc = TextUtil.escapeHtml;

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function absoluteUrl(baseUrl: string, value: string | null | undefined) {
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return `${baseUrl}${value.startsWith('/') ? '' : '/'}${value}`;
}

function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

/** Converts Markdown into a small, safe HTML outline (headings + paragraphs). */
function markdownToSafeHtml(markdown: string, maxBlocks = 60): string {
  const blocks = markdown
    .replace(/\r\n?/g, '\n')
    .replace(/```[\s\S]*?```/g, '\n')
    .split(/\n{2,}/);
  const html: string[] = [];
  for (const block of blocks) {
    if (html.length >= maxBlocks) break;
    const trimmed = block.trim();
    if (!trimmed || /^\[\^[^\]]+\]:/.test(trimmed)) continue;
    const heading = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (heading && !trimmed.includes('\n')) {
      const level = Math.min(Math.max(heading[1]?.length ?? 2, 2), 4);
      html.push(
        `<h${level}>${esc(TextUtil.markdownToPlain(heading[2] ?? ''))}</h${level}>`,
      );
      continue;
    }
    const plain = TextUtil.markdownToPlain(trimmed);
    if (plain) html.push(`<p>${esc(plain)}</p>`);
  }
  return html.join('\n');
}

/**
 * Server-side rendering of crawler-facing HTML. Social bots and search engines
 * are routed here by nginx (see frontend-dev/nginx/default.conf) so that
 * previews carry real titles, descriptions, OG images and JSON-LD.
 */
export class SeoService {
  constructor(
    private readonly postService: PostService,
    private readonly settingsService: SettingsService,
    private readonly seoRepository: SeoRepository = new SeoRepository(),
    private readonly discoveryService: DiscoveryService = new DiscoveryService(),
    private readonly cache: RedisCache = new RedisCache(),
  ) {}

  public static normalizePath(raw: string | undefined): string {
    let path = (raw ?? '/').split('#')[0]?.split('?')[0] ?? '/';
    try {
      path = decodeURIComponent(path);
    } catch {
      // keep the raw value when it is not valid percent-encoding
    }
    if (!path.startsWith('/')) path = `/${path}`;
    path = path.replace(/\/{2,}/g, '/');
    if (path.length > 1) path = path.replace(/\/+$/, '');
    return path.slice(0, 300);
  }

  public async render(path: string, baseUrl: string): Promise<RenderedPage> {
    const cacheKey = `${CACHE_PREFIX}${baseUrl}${path}`;
    const cached = await this.cache.get<RenderedPage>(cacheKey);
    if (cached) return cached;

    const settings = await this.settingsService.getSettings();
    const meta = await this.resolve(path, baseUrl, settings);
    const page: RenderedPage = {
      status: meta.status ?? 200,
      html: this.toHtml(meta, baseUrl, settings),
    };
    await this.cache.set(cacheKey, page, CACHE_TTL_SECONDS);
    return page;
  }

  private defaultImage(baseUrl: string, settings: ISiteSettingsProps) {
    return settings.seo?.ogImage
      ? absoluteUrl(baseUrl, settings.seo.ogImage)
      : `${baseUrl}/api/v1/og/default.png`;
  }

  private siteTitle(settings: ISiteSettingsProps): string {
    return settings.seo?.defaultTitle || settings.blogName;
  }

  private siteDescription(settings: ISiteSettingsProps): string {
    return (
      settings.seo?.defaultDescription ||
      settings.description ||
      settings.blogTagline
    );
  }

  private webSiteLd(baseUrl: string, settings: ISiteSettingsProps) {
    return {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: settings.blogName,
      url: `${baseUrl}/`,
      description: this.siteDescription(settings),
      inLanguage: 'vi-VN',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${baseUrl}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    };
  }

  private personLd(baseUrl: string, settings: ISiteSettingsProps) {
    const sameAs = Object.values(settings.socialLinks ?? {}).filter(
      (link): link is string =>
        typeof link === 'string' && /^https?:/.test(link),
    );
    return {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: settings.authorName,
      jobTitle: settings.authorRole || undefined,
      description: settings.authorBio || undefined,
      image: settings.authorAvatar
        ? absoluteUrl(baseUrl, settings.authorAvatar)
        : undefined,
      url: `${baseUrl}/about`,
      sameAs: sameAs.length > 0 ? sameAs : undefined,
    };
  }

  private breadcrumbLd(
    baseUrl: string,
    items: { name: string; path: string }[],
  ) {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: `${baseUrl}${item.path}`,
      })),
    };
  }

  private postListHtml(baseUrl: string, posts: IPostProps[]): string {
    if (posts.length === 0) return '';
    const items = posts
      .map((post) => {
        const url = `${baseUrl}/blog/${encodeURIComponent(post.slug)}`;
        const date = toIso(post.publishedAt);
        return `<li><a href="${esc(url)}">${esc(post.title)}</a>${
          date ? ` <time datetime="${date}">${date.slice(0, 10)}</time>` : ''
        }${post.excerpt ? `<p>${esc(post.excerpt)}</p>` : ''}</li>`;
      })
      .join('\n');
    return `<ul>\n${items}\n</ul>`;
  }

  private async resolve(
    path: string,
    baseUrl: string,
    settings: ISiteSettingsProps,
  ): Promise<PageMeta> {
    const siteTitle = this.siteTitle(settings);
    const siteDescription = this.siteDescription(settings);
    const segments = path.split('/').filter(Boolean);
    const [first, second] = segments;
    const listing = async (
      filter: { categorySlug?: string; tagSlug?: string } = {},
    ) =>
      (
        await this.postService.getPublishedPosts({
          page: 1,
          limit: 20,
          ...filter,
        })
      ).items;

    // Home
    if (segments.length === 0) {
      const posts = await listing();
      return {
        title: siteTitle,
        description: siteDescription,
        path: '/',
        heading: settings.blogName,
        jsonLd: [
          this.webSiteLd(baseUrl, settings),
          this.personLd(baseUrl, settings),
        ],
        bodyHtml: `<p>${esc(settings.blogTagline || siteDescription)}</p>\n${this.postListHtml(baseUrl, posts)}`,
      };
    }

    // Article
    if (first === 'blog' && second && segments.length === 2) {
      let post: IPostProps;
      try {
        post = await this.postService.getPublishedPostBySlug(second);
      } catch (error) {
        if (error instanceof AppError && error.statusCode === 404) {
          return this.notFound(path, settings);
        }
        throw error;
      }
      const postPath = `/blog/${encodeURIComponent(post.slug)}`;
      const plain = TextUtil.markdownToPlain(post.content);
      const description = TextUtil.truncate(post.excerpt || plain, 200);
      const image = `${baseUrl}/api/v1/og/${encodeURIComponent(post.slug)}.png`;
      const category = post.categories?.[0];
      const publishedAt = toIso(post.publishedAt);
      const modifiedAt = toIso(post.updatedAt) ?? publishedAt;
      const crumbs = [
        { name: settings.blogName, path: '/' },
        { name: 'Blog', path: '/blog' },
        ...(category
          ? [
              {
                name: category.name,
                path: `/categories/${encodeURIComponent(category.slug)}`,
              },
            ]
          : []),
        { name: post.title, path: postPath },
      ];
      const tagLinks = (post.tags ?? [])
        .map(
          (tag) =>
            `<a href="${esc(`${baseUrl}/tags/${encodeURIComponent(tag.slug)}`)}">#${esc(tag.name)}</a>`,
        )
        .join(' ');
      return {
        title: `${post.title} — ${settings.blogName}`,
        description,
        path: postPath,
        type: 'article',
        image,
        imageAlt: post.title,
        publishedAt,
        modifiedAt,
        section: category?.name ?? null,
        tags: (post.tags ?? []).map((tag) => tag.name),
        heading: post.title,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            mainEntityOfPage: {
              '@type': 'WebPage',
              '@id': `${baseUrl}${postPath}`,
            },
            headline: TextUtil.truncate(post.title, 110),
            description,
            image: [
              image,
              ...(post.coverImage
                ? [absoluteUrl(baseUrl, post.coverImage)]
                : []),
            ],
            datePublished: publishedAt ?? undefined,
            dateModified: modifiedAt ?? undefined,
            wordCount: plain.split(/\s+/).filter(Boolean).length,
            articleSection: category?.name,
            keywords:
              (post.tags ?? []).map((tag) => tag.name).join(', ') || undefined,
            inLanguage: 'vi-VN',
            author: {
              '@type': 'Person',
              name: settings.authorName,
              url: `${baseUrl}/about`,
            },
            publisher: {
              '@type': 'Organization',
              name: settings.blogName,
              logo: {
                '@type': 'ImageObject',
                url: this.defaultImage(baseUrl, settings),
              },
            },
          },
          this.breadcrumbLd(baseUrl, crumbs),
        ],
        bodyHtml: [
          `<p><em>${esc(settings.authorName)}</em>${
            publishedAt
              ? ` · <time datetime="${publishedAt}">${publishedAt.slice(0, 10)}</time>`
              : ''
          }${category ? ` · <a href="${esc(`${baseUrl}/categories/${encodeURIComponent(category.slug)}`)}">${esc(category.name)}</a>` : ''}</p>`,
          post.excerpt ? `<p><strong>${esc(post.excerpt)}</strong></p>` : '',
          markdownToSafeHtml(post.content),
          tagLinks ? `<p>${tagLinks}</p>` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      };
    }

    if (first === 'blog' && segments.length === 1) {
      const posts = await listing();
      return {
        title: `Blog — ${settings.blogName}`,
        description: siteDescription,
        path: '/blog',
        heading: 'Blog',
        jsonLd: [
          this.breadcrumbLd(baseUrl, [
            { name: settings.blogName, path: '/' },
            { name: 'Blog', path: '/blog' },
          ]),
        ],
        bodyHtml: this.postListHtml(baseUrl, posts),
      };
    }

    if (first === 'about' && segments.length === 1) {
      return {
        title: `${settings.authorName} — ${settings.blogName}`,
        description: TextUtil.truncate(
          settings.authorBio || siteDescription,
          200,
        ),
        path: '/about',
        type: 'profile',
        image: settings.authorAvatar
          ? absoluteUrl(baseUrl, settings.authorAvatar)
          : undefined,
        heading: settings.authorName,
        jsonLd: [this.personLd(baseUrl, settings)],
        bodyHtml: [
          settings.authorRole ? `<p>${esc(settings.authorRole)}</p>` : '',
          settings.authorBio ? `<p>${esc(settings.authorBio)}</p>` : '',
          settings.about?.philosophyContent
            ? `<p>${esc(settings.about.philosophyContent)}</p>`
            : '',
        ]
          .filter(Boolean)
          .join('\n'),
      };
    }

    if (first === 'archive' && segments.length === 1) {
      const posts = await this.discoveryService.getArchive();
      const items = posts
        .slice(0, 300)
        .map((post) => {
          const date = toIso(post.publishedAt);
          return `<li><a href="${esc(`${baseUrl}/blog/${encodeURIComponent(post.slug)}`)}">${esc(post.title)}</a>${date ? ` <time datetime="${date}">${date.slice(0, 10)}</time>` : ''}</li>`;
        })
        .join('\n');
      return {
        title: `Archive — ${settings.blogName}`,
        description: `${posts.length} bài viết, sắp xếp theo thời gian.`,
        path: '/archive',
        heading: 'Archive',
        jsonLd: [
          this.breadcrumbLd(baseUrl, [
            { name: settings.blogName, path: '/' },
            { name: 'Archive', path: '/archive' },
          ]),
        ],
        bodyHtml: `<ul>\n${items}\n</ul>`,
      };
    }

    if (first === 'series' && segments.length === 1) {
      const series = await this.discoveryService.listSeries();
      return {
        title: `Series — ${settings.blogName}`,
        description: series.length
          ? `Các chuỗi bài viết: ${series.map((s) => s.name).join(', ')}`.slice(
              0,
              200,
            )
          : siteDescription,
        path: '/series',
        heading: 'Series',
        jsonLd: [
          this.breadcrumbLd(baseUrl, [
            { name: settings.blogName, path: '/' },
            { name: 'Series', path: '/series' },
          ]),
        ],
        bodyHtml: `<ul>\n${series
          .map(
            (s) =>
              `<li><a href="${esc(`${baseUrl}/series/${encodeURIComponent(s.slug)}`)}">${esc(s.name)}</a> (${s.postCount})${s.description ? `<p>${esc(s.description)}</p>` : ''}</li>`,
          )
          .join('\n')}\n</ul>`,
      };
    }

    if (first === 'series' && second && segments.length === 2) {
      let series;
      try {
        series = await this.discoveryService.getSeriesBySlug(second);
      } catch (error) {
        if (error instanceof AppError && error.statusCode === 404) {
          return this.notFound(path, settings);
        }
        throw error;
      }
      const seriesPath = `/series/${encodeURIComponent(series.slug)}`;
      return {
        title: `${series.name} — Series — ${settings.blogName}`,
        description: TextUtil.truncate(
          series.description ||
            `${series.postCount} bài viết trong series ${series.name}.`,
          200,
        ),
        path: seriesPath,
        image: series.coverImage
          ? absoluteUrl(baseUrl, series.coverImage)
          : undefined,
        heading: series.name,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: series.name,
            numberOfItems: series.postCount,
            itemListElement: series.posts.map((post, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              url: `${baseUrl}/blog/${encodeURIComponent(post.slug)}`,
              name: post.title,
            })),
          },
          this.breadcrumbLd(baseUrl, [
            { name: settings.blogName, path: '/' },
            { name: 'Series', path: '/series' },
            { name: series.name, path: seriesPath },
          ]),
        ],
        bodyHtml: `<ol>\n${series.posts
          .map(
            (post) =>
              `<li><a href="${esc(`${baseUrl}/blog/${encodeURIComponent(post.slug)}`)}">${esc(post.title)}</a>${post.excerpt ? `<p>${esc(post.excerpt)}</p>` : ''}</li>`,
          )
          .join('\n')}\n</ol>`,
      };
    }

    if (
      (first === 'categories' || first === 'tags') &&
      second &&
      segments.length === 2
    ) {
      const isCategory = first === 'categories';
      const entries = isCategory
        ? await this.seoRepository.findCategoriesWithPosts()
        : await this.seoRepository.findTagsWithPosts();
      const entry = entries.find((item) => item.slug === second);
      if (!entry) return this.notFound(path, settings);
      const posts = await listing(
        isCategory ? { categorySlug: entry.slug } : { tagSlug: entry.slug },
      );
      const label = isCategory ? entry.name : `#${entry.name}`;
      const entryPath = `/${first}/${encodeURIComponent(entry.slug)}`;
      return {
        title: `${label} — ${settings.blogName}`,
        description: TextUtil.truncate(
          entry.description ||
            `${entry.postCount} bài viết về ${entry.name} trên ${settings.blogName}.`,
          200,
        ),
        path: entryPath,
        heading: label,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: label,
            url: `${baseUrl}${entryPath}`,
          },
          this.breadcrumbLd(baseUrl, [
            { name: settings.blogName, path: '/' },
            { name: label, path: entryPath },
          ]),
        ],
        bodyHtml: this.postListHtml(baseUrl, posts),
      };
    }

    if (first === 'search' && segments.length === 1) {
      return {
        title: `Search — ${settings.blogName}`,
        description: siteDescription,
        path: '/search',
        noindex: true,
        heading: 'Search',
        jsonLd: [this.webSiteLd(baseUrl, settings)],
        bodyHtml: '',
      };
    }

    if (first === 'admin' || first === 'reading-list') {
      return {
        title: settings.blogName,
        description: siteDescription,
        path,
        noindex: true,
        heading: settings.blogName,
        jsonLd: [],
        bodyHtml: '',
      };
    }

    return this.notFound(path, settings);
  }

  private notFound(path: string, settings: ISiteSettingsProps): PageMeta {
    return {
      status: 404,
      title: `404 — ${settings.blogName}`,
      description: this.siteDescription(settings),
      path,
      noindex: true,
      heading: '404',
      jsonLd: [],
      bodyHtml: '<p>Page not found.</p>',
    };
  }

  private toHtml(
    meta: PageMeta,
    baseUrl: string,
    settings: ISiteSettingsProps,
  ) {
    const canonical = `${baseUrl}${meta.path === '/' ? '/' : meta.path}`;
    const image = meta.image || this.defaultImage(baseUrl, settings);
    const description = TextUtil.truncate(meta.description || '', 300);
    const tags: string[] = [
      '<meta charset="utf-8" />',
      '<meta name="viewport" content="width=device-width, initial-scale=1" />',
      `<title>${esc(meta.title)}</title>`,
      `<meta name="description" content="${esc(description)}" />`,
      `<meta name="robots" content="${meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}" />`,
      `<link rel="canonical" href="${esc(canonical)}" />`,
      `<link rel="alternate" type="application/rss+xml" title="${esc(settings.blogName)}" href="${esc(`${baseUrl}/rss.xml`)}" />`,
      `<meta property="og:site_name" content="${esc(settings.blogName)}" />`,
      '<meta property="og:locale" content="vi_VN" />',
      `<meta property="og:type" content="${meta.type ?? 'website'}" />`,
      `<meta property="og:title" content="${esc(meta.title)}" />`,
      `<meta property="og:description" content="${esc(description)}" />`,
      `<meta property="og:url" content="${esc(canonical)}" />`,
      `<meta property="og:image" content="${esc(image)}" />`,
      `<meta property="og:image:alt" content="${esc(meta.imageAlt ?? meta.title)}" />`,
      '<meta name="twitter:card" content="summary_large_image" />',
      `<meta name="twitter:title" content="${esc(meta.title)}" />`,
      `<meta name="twitter:description" content="${esc(description)}" />`,
      `<meta name="twitter:image" content="${esc(image)}" />`,
    ];
    if (image.includes('/api/v1/og/')) {
      tags.push(
        '<meta property="og:image:type" content="image/png" />',
        '<meta property="og:image:width" content="1200" />',
        '<meta property="og:image:height" content="630" />',
      );
    }
    if (meta.type === 'article') {
      if (meta.publishedAt)
        tags.push(
          `<meta property="article:published_time" content="${meta.publishedAt}" />`,
        );
      if (meta.modifiedAt)
        tags.push(
          `<meta property="article:modified_time" content="${meta.modifiedAt}" />`,
        );
      tags.push(
        `<meta property="article:author" content="${esc(settings.authorName)}" />`,
      );
      if (meta.section)
        tags.push(
          `<meta property="article:section" content="${esc(meta.section)}" />`,
        );
      for (const tag of meta.tags ?? []) {
        tags.push(`<meta property="article:tag" content="${esc(tag)}" />`);
      }
    }
    for (const ld of meta.jsonLd) {
      tags.push(
        `<script type="application/ld+json">${safeJsonLd(ld)}</script>`,
      );
    }

    const nav = [
      ['/', settings.blogName],
      ['/blog', 'Blog'],
      ['/archive', 'Archive'],
      ['/series', 'Series'],
      ['/about', 'About'],
    ]
      .map(
        ([href, label]) =>
          `<a href="${esc(`${baseUrl}${href}`)}">${esc(label ?? '')}</a>`,
      )
      .join(' · ');

    return `<!doctype html>
<html lang="vi">
<head>
${tags.join('\n')}
</head>
<body>
<header><nav>${nav}</nav></header>
<main>
<article>
<h1>${esc(meta.heading)}</h1>
${meta.bodyHtml}
</article>
</main>
<footer><p>&copy; ${new Date().getFullYear()} ${esc(settings.blogName)}</p></footer>
</body>
</html>`;
  }
}
