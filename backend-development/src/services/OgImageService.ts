import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { RedisCache } from '../redis/RedisCache.js';
import { TextUtil } from '../utils/TextUtil.js';
import { PostService } from './PostService.js';
import { SettingsService } from './SettingsService.js';

const require = createRequire(import.meta.url);

const WIDTH = 1200;
const HEIGHT = 630;
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;

const COLORS = {
  paper: '#FBFBF9',
  ink: '#111215',
  muted: '#5C5F66',
  accent: '#C93B2B',
  rule: '#D9D7D0',
};

type SatoriElement = Parameters<typeof satori>[0];
type SatoriFont = Parameters<typeof satori>[1]['fonts'][number];

interface Node {
  type: string;
  props: {
    style?: Record<string, string | number>;
    children?: Node | string | (Node | string)[];
  };
}

function h(
  type: string,
  style: Record<string, string | number>,
  children?: Node | string | (Node | string)[],
): Node {
  return { type, props: { style, children } };
}

interface CardInput {
  kicker: string;
  title: string;
  subtitle: string | null;
  footerLeft: string;
  footerRight: string;
}

/**
 * Renders 1200x630 Open Graph cards (Swiss editorial style) with satori and
 * resvg. Fonts are Be Vietnam Pro (latin + vietnamese subsets) so diacritics
 * render correctly. PNGs are cached in Redis keyed by post updatedAt.
 */
export class OgImageService {
  private static fontsPromise: Promise<SatoriFont[]> | null = null;

  constructor(
    private readonly postService: PostService,
    private readonly settingsService: SettingsService,
    private readonly cache: RedisCache = new RedisCache(),
  ) {}

  private static loadFonts(): Promise<SatoriFont[]> {
    if (!OgImageService.fontsPromise) {
      const load = async (
        subset: string,
        weight: 400 | 700,
      ): Promise<SatoriFont> => {
        const file = require.resolve(
          `@fontsource/be-vietnam-pro/files/be-vietnam-pro-${subset}-${weight}-normal.woff`,
        );
        const data = await readFile(file);
        return {
          name: subset === 'vietnamese' ? 'BVP Vietnamese' : 'BVP Latin',
          data: data.buffer.slice(
            data.byteOffset,
            data.byteOffset + data.byteLength,
          ) as ArrayBuffer,
          weight,
          style: 'normal',
        };
      };
      OgImageService.fontsPromise = Promise.all([
        load('latin', 400),
        load('latin', 700),
        load('vietnamese', 400),
        load('vietnamese', 700),
      ]).catch((error: unknown) => {
        OgImageService.fontsPromise = null;
        throw error;
      });
    }
    return OgImageService.fontsPromise;
  }

  private titleSize(title: string): number {
    const length = Array.from(title).length;
    if (length <= 36) return 76;
    if (length <= 64) return 62;
    if (length <= 96) return 52;
    return 44;
  }

  private buildCard(input: CardInput): Node {
    const title = TextUtil.truncate(input.title, 140);
    return h(
      'div',
      {
        width: WIDTH,
        height: HEIGHT,
        display: 'flex',
        flexDirection: 'row',
        backgroundColor: COLORS.paper,
        fontFamily: "'BVP Latin', 'BVP Vietnamese'",
        color: COLORS.ink,
      },
      [
        h('div', { width: 18, height: HEIGHT, backgroundColor: COLORS.accent }),
        h(
          'div',
          {
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flexGrow: 1,
            padding: '64px 72px 56px 64px',
          },
          [
            h(
              'div',
              {
                display: 'flex',
                alignItems: 'center',
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: 4,
                textTransform: 'uppercase',
                color: COLORS.accent,
              },
              [
                h('div', {
                  width: 40,
                  height: 4,
                  backgroundColor: COLORS.accent,
                  marginRight: 20,
                }),
                TextUtil.truncate(input.kicker, 48),
              ],
            ),
            h(
              'div',
              {
                display: 'flex',
                flexDirection: 'column',
              },
              [
                h(
                  'div',
                  {
                    fontSize: this.titleSize(title),
                    fontWeight: 700,
                    lineHeight: 1.12,
                    letterSpacing: -1.5,
                  },
                  title,
                ),
                ...(input.subtitle
                  ? [
                      h(
                        'div',
                        {
                          marginTop: 24,
                          fontSize: 28,
                          lineHeight: 1.4,
                          color: COLORS.muted,
                        },
                        TextUtil.truncate(input.subtitle, 120),
                      ),
                    ]
                  : []),
              ],
            ),
            h(
              'div',
              {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: `2px solid ${COLORS.ink}`,
                paddingTop: 24,
                fontSize: 24,
              },
              [
                h(
                  'div',
                  { display: 'flex', fontWeight: 700 },
                  TextUtil.truncate(input.footerLeft, 60),
                ),
                h(
                  'div',
                  { display: 'flex', color: COLORS.muted },
                  TextUtil.truncate(input.footerRight, 40),
                ),
              ],
            ),
          ],
        ),
      ],
    );
  }

  private async renderPng(input: CardInput): Promise<Buffer> {
    const fonts = await OgImageService.loadFonts();
    const svg = await satori(
      this.buildCard(input) as unknown as SatoriElement,
      {
        width: WIDTH,
        height: HEIGHT,
        fonts,
      },
    );
    const png = new Resvg(svg, {
      fitTo: { mode: 'width', value: WIDTH },
      font: { loadSystemFonts: false },
    })
      .render()
      .asPng();
    return Buffer.from(png);
  }

  private async cached(
    key: string,
    build: () => Promise<CardInput>,
  ): Promise<Buffer> {
    const hit = await this.cache.get<string>(key);
    if (hit) return Buffer.from(hit, 'base64');
    const png = await this.renderPng(await build());
    await this.cache.set(key, png.toString('base64'), CACHE_TTL_SECONDS);
    return png;
  }

  public async renderDefault(host: string): Promise<Buffer> {
    const settings = await this.settingsService.getSettings();
    const version = new Date(settings.updatedAt).getTime() || 0;
    return this.cached(`og:image:__default:${host}:${version}`, async () => ({
      kicker: settings.blogName,
      title:
        settings.blogTagline || settings.seo?.defaultTitle || settings.blogName,
      subtitle: settings.description || null,
      footerLeft: settings.authorName,
      footerRight: host,
    }));
  }

  /** Throws AppError 404 (from PostService) when the post is not published. */
  public async renderPost(slug: string, host: string): Promise<Buffer> {
    const post = await this.postService.getPublishedPostBySlug(slug);
    const version = new Date(post.updatedAt).getTime() || 0;
    return this.cached(`og:image:${post.slug}:${version}:${host}`, async () => {
      const settings = await this.settingsService.getSettings();
      const plain = TextUtil.markdownToPlain(post.content);
      const minutes = TextUtil.estimateReadingMinutes(plain);
      const published = post.publishedAt ? new Date(post.publishedAt) : null;
      const dateLabel = published
        ? published.toLocaleDateString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            timeZone: 'Asia/Ho_Chi_Minh',
          })
        : '';
      const kicker = post.seriesName
        ? `${post.seriesName}${post.seriesOrder ? ` · #${post.seriesOrder}` : ''}`
        : (post.categories?.[0]?.name ?? settings.blogName);
      return {
        kicker,
        title: post.title,
        subtitle: post.excerpt ? TextUtil.markdownToPlain(post.excerpt) : null,
        footerLeft: [settings.authorName, dateLabel, `${minutes} phút đọc`]
          .filter(Boolean)
          .join('  ·  '),
        footerRight: host,
      };
    });
  }
}
