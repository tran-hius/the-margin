import { RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';

interface ArchiveRow extends RowDataPacket {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  cover_image: string | null;
  published_at: Date | null;
  updated_at: Date;
  series_name: string | null;
  series_order: number | null;
  content_length: number;
  category_name: string | null;
  category_slug: string | null;
}

export interface DiscoveryPostRecord {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImage: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
  seriesName: string | null;
  seriesOrder: number | null;
  readingMinutes: number;
  category: { name: string; slug: string } | null;
}

/** Approximate characters per reading minute for mixed vi/en Markdown. */
const CHARS_PER_MINUTE = 1100;

export class DiscoveryRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private mapRow(row: ArchiveRow): DiscoveryPostRecord {
    return {
      id: Number(row.id),
      slug: row.slug,
      title: row.title,
      excerpt: row.excerpt,
      coverImage: row.cover_image,
      publishedAt: row.published_at ? new Date(row.published_at) : null,
      updatedAt: new Date(row.updated_at),
      seriesName: row.series_name,
      seriesOrder:
        row.series_order === null || row.series_order === undefined
          ? null
          : Number(row.series_order),
      readingMinutes: Math.max(
        1,
        Math.ceil(Number(row.content_length || 0) / CHARS_PER_MINUTE),
      ),
      category:
        row.category_name && row.category_slug
          ? { name: row.category_name, slug: row.category_slug }
          : null,
    };
  }

  private baseSelect(): string {
    return `SELECT p.id, p.slug, p.title, p.excerpt, p.cover_image, p.published_at,
              p.updated_at, p.series_name, p.series_order,
              CHAR_LENGTH(p.content) AS content_length,
              (SELECT c.name FROM post_categories pc
                 INNER JOIN categories c ON c.id = pc.category_id
                 WHERE pc.post_id = p.id ORDER BY c.name ASC LIMIT 1) AS category_name,
              (SELECT c.slug FROM post_categories pc
                 INNER JOIN categories c ON c.id = pc.category_id
                 WHERE pc.post_id = p.id ORDER BY c.name ASC LIMIT 1) AS category_slug
            FROM posts p`;
  }

  /** Every published post, newest first (lightweight columns only). */
  public async findPublishedForArchive(): Promise<DiscoveryPostRecord[]> {
    const [rows] = await this.db.getPool().query<ArchiveRow[]>(
      `${this.baseSelect()}
       WHERE p.status = 'PUBLISHED'
       ORDER BY COALESCE(p.published_at, p.created_at) DESC, p.id DESC`,
    );
    return rows.map((row) => this.mapRow(row));
  }

  /** Published posts that belong to any series, ordered for grouping. */
  public async findPublishedInSeries(): Promise<DiscoveryPostRecord[]> {
    const [rows] = await this.db.getPool().query<ArchiveRow[]>(
      `${this.baseSelect()}
       WHERE p.status = 'PUBLISHED'
         AND p.series_name IS NOT NULL
         AND TRIM(p.series_name) <> ''
       ORDER BY p.series_name ASC,
                (p.series_order IS NULL) ASC, p.series_order ASC,
                COALESCE(p.published_at, p.created_at) ASC, p.id ASC`,
    );
    return rows.map((row) => this.mapRow(row));
  }
}
