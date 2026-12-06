import { RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import { TextUtil } from '../utils/TextUtil.js';
import { logger } from '../utils/Logger.js';

interface StalePostRow extends RowDataPacket {
  id: number;
  title: string;
  excerpt: string | null;
  content: string;
  series_name: string | null;
  updated_at: Date;
}

interface SearchHitRow extends RowDataPacket {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  published_at: Date | null;
  series_name: string | null;
  category_name: string | null;
  category_slug: string | null;
  score: number;
}

interface CountRow extends RowDataPacket {
  total: number;
}

export interface SearchHitRecord {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  publishedAt: Date | null;
  seriesName: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  score: number;
}

const SYNC_BATCH_SIZE = 200;
const SYNC_MAX_BATCHES = 50;

function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Accent-folded search index over published posts.
 *
 * The index lives in `post_search_index` (migration 006). Rows are refreshed
 * lazily: before each search every post whose `updated_at` differs from the
 * indexed `source_updated_at` is re-folded. This keeps the write path of
 * PostRepository untouched while staying consistent within one request.
 */
export class SearchRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  public async syncIndex(): Promise<number> {
    const pool = this.db.getPool();
    let indexed = 0;

    for (let batch = 0; batch < SYNC_MAX_BATCHES; batch++) {
      const [rows] = await pool.query<StalePostRow[]>(
        `SELECT p.id, p.title, p.excerpt, p.content, p.series_name, p.updated_at
         FROM posts p
         LEFT JOIN post_search_index s ON s.post_id = p.id
         WHERE s.post_id IS NULL
            OR s.source_updated_at IS NULL
            OR s.source_updated_at <> p.updated_at
         LIMIT ${SYNC_BATCH_SIZE}`,
      );
      if (rows.length === 0) break;

      const values: unknown[] = [];
      const placeholders = rows
        .map((row) => {
          const title = TextUtil.fold(row.title).slice(0, 500);
          const body = TextUtil.fold(
            [
              row.series_name ?? '',
              row.excerpt ?? '',
              TextUtil.markdownToPlain(row.content ?? ''),
            ].join(' '),
          );
          values.push(Number(row.id), title, body, row.updated_at);
          return '(?, ?, ?, ?)';
        })
        .join(', ');

      await pool.query(
        `INSERT INTO post_search_index (post_id, title_text, body_text, source_updated_at)
         VALUES ${placeholders}
         ON DUPLICATE KEY UPDATE
           title_text = VALUES(title_text),
           body_text = VALUES(body_text),
           source_updated_at = VALUES(source_updated_at)`,
        values,
      );
      indexed += rows.length;
      if (rows.length < SYNC_BATCH_SIZE) break;
    }

    if (indexed > 0) {
      logger.info({ indexed }, 'Search index refreshed');
    }
    return indexed;
  }

  public async search(
    terms: string[],
    page: number,
    limit: number,
  ): Promise<{ items: SearchHitRecord[]; total: number }> {
    if (terms.length === 0) {
      return { items: [], total: 0 };
    }

    const whereParts: string[] = ["p.status = 'PUBLISHED'"];
    const whereValues: unknown[] = [];
    for (const term of terms) {
      const like = `%${escapeLike(term)}%`;
      whereParts.push('(s.title_text LIKE ? OR s.body_text LIKE ?)');
      whereValues.push(like, like);
    }
    const whereSql = whereParts.join(' AND ');

    const pool = this.db.getPool();
    const [countRows] = await pool.query<CountRow[]>(
      `SELECT COUNT(*) AS total
       FROM post_search_index s
       INNER JOIN posts p ON p.id = s.post_id
       WHERE ${whereSql}`,
      whereValues,
    );
    const total = Number(countRows[0]?.total ?? 0);
    if (total === 0) {
      return { items: [], total: 0 };
    }

    const phrase = terms.join(' ');
    const offset = (page - 1) * limit;
    const [rows] = await pool.query<SearchHitRow[]>(
      `SELECT p.id, p.title, p.slug, p.excerpt, p.content, p.cover_image,
              p.published_at, p.series_name,
              (SELECT c.name FROM post_categories pc
                 INNER JOIN categories c ON c.id = pc.category_id
                 WHERE pc.post_id = p.id ORDER BY c.name ASC LIMIT 1) AS category_name,
              (SELECT c.slug FROM post_categories pc
                 INNER JOIN categories c ON c.id = pc.category_id
                 WHERE pc.post_id = p.id ORDER BY c.name ASC LIMIT 1) AS category_slug,
              (MATCH(s.title_text, s.body_text) AGAINST (? IN NATURAL LANGUAGE MODE)
                + (CASE WHEN s.title_text LIKE ? THEN 10 ELSE 0 END)
                + (CASE WHEN s.title_text LIKE ? THEN 3 ELSE 0 END)) AS score
       FROM post_search_index s
       INNER JOIN posts p ON p.id = s.post_id
       WHERE ${whereSql}
       ORDER BY score DESC, p.published_at DESC, p.id DESC
       LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
      [
        phrase,
        `%${escapeLike(phrase)}%`,
        `%${escapeLike(terms[0] ?? '')}%`,
        ...whereValues,
      ],
    );

    return {
      total,
      items: rows.map((row) => ({
        id: Number(row.id),
        title: row.title,
        slug: row.slug,
        excerpt: row.excerpt,
        content: row.content,
        coverImage: row.cover_image,
        publishedAt: row.published_at ? new Date(row.published_at) : null,
        seriesName: row.series_name,
        categoryName: row.category_name,
        categorySlug: row.category_slug,
        score: Number(row.score) || 0,
      })),
    };
  }
}
