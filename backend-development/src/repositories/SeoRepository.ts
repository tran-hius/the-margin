import { RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';

interface SitemapPostRow extends RowDataPacket {
  slug: string;
  updated_at: Date;
  published_at: Date | null;
  is_featured: number | boolean;
}

interface TaxonomyRow extends RowDataPacket {
  slug: string;
  name: string;
  description: string | null;
  last_modified: Date | null;
  post_count: number;
}

interface SeriesRow extends RowDataPacket {
  series_name: string;
  last_modified: Date | null;
}

interface CountRow extends RowDataPacket {
  total: number;
}

export interface SitemapPostEntry {
  slug: string;
  lastModified: Date;
  isFeatured: boolean;
}

export interface TaxonomyEntry {
  slug: string;
  name: string;
  description: string | null;
  lastModified: Date | null;
  postCount: number;
}

export interface SeriesEntry {
  name: string;
  lastModified: Date | null;
}

/** Read-only queries used for sitemaps and server-rendered SEO pages. */
export class SeoRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  public async countPublishedPosts(): Promise<number> {
    const [rows] = await this.db
      .getPool()
      .query<CountRow[]>(
        "SELECT COUNT(*) AS total FROM posts WHERE status = 'PUBLISHED'",
      );
    return Number(rows[0]?.total ?? 0);
  }

  public async findPublishedPostsPage(
    offset: number,
    limit: number,
  ): Promise<SitemapPostEntry[]> {
    const [rows] = await this.db.getPool().query<SitemapPostRow[]>(
      `SELECT slug, updated_at, published_at, is_featured
       FROM posts
       WHERE status = 'PUBLISHED'
       ORDER BY id ASC
       LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    );
    return rows.map((row) => ({
      slug: row.slug,
      lastModified: new Date(row.updated_at ?? row.published_at),
      isFeatured: Boolean(row.is_featured),
    }));
  }

  public async findLatestPublishedUpdate(): Promise<Date | null> {
    const [rows] = await this.db
      .getPool()
      .query<(RowDataPacket & { last_modified: Date | null })[]>(
        "SELECT MAX(updated_at) AS last_modified FROM posts WHERE status = 'PUBLISHED'",
      );
    const value = rows[0]?.last_modified;
    return value ? new Date(value) : null;
  }

  public async findCategoriesWithPosts(): Promise<TaxonomyEntry[]> {
    const [rows] = await this.db.getPool().query<TaxonomyRow[]>(
      `SELECT c.slug, c.name, c.description,
              MAX(p.updated_at) AS last_modified, COUNT(p.id) AS post_count
       FROM categories c
       INNER JOIN post_categories pc ON pc.category_id = c.id
       INNER JOIN posts p ON p.id = pc.post_id AND p.status = 'PUBLISHED'
       GROUP BY c.id, c.slug, c.name, c.description
       ORDER BY c.name ASC`,
    );
    return rows.map((row) => this.mapTaxonomy(row));
  }

  public async findTagsWithPosts(): Promise<TaxonomyEntry[]> {
    const [rows] = await this.db.getPool().query<TaxonomyRow[]>(
      `SELECT t.slug, t.name, NULL AS description,
              MAX(p.updated_at) AS last_modified, COUNT(p.id) AS post_count
       FROM tags t
       INNER JOIN post_tags pt ON pt.tag_id = t.id
       INNER JOIN posts p ON p.id = pt.post_id AND p.status = 'PUBLISHED'
       GROUP BY t.id, t.slug, t.name
       ORDER BY t.name ASC`,
    );
    return rows.map((row) => this.mapTaxonomy(row));
  }

  public async findSeries(): Promise<SeriesEntry[]> {
    const [rows] = await this.db.getPool().query<SeriesRow[]>(
      `SELECT series_name, MAX(updated_at) AS last_modified
       FROM posts
       WHERE status = 'PUBLISHED' AND series_name IS NOT NULL AND TRIM(series_name) <> ''
       GROUP BY series_name
       ORDER BY series_name ASC`,
    );
    return rows.map((row) => ({
      name: row.series_name.trim(),
      lastModified: row.last_modified ? new Date(row.last_modified) : null,
    }));
  }

  private mapTaxonomy(row: TaxonomyRow): TaxonomyEntry {
    return {
      slug: row.slug,
      name: row.name,
      description: row.description,
      lastModified: row.last_modified ? new Date(row.last_modified) : null,
      postCount: Number(row.post_count || 0),
    };
  }
}
