import { RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import {
  IDailyViewPoint,
  IReferrerAnalytics,
  ITopPostAnalytics,
} from '../interfaces/analytics.interface.js';
import {
  IAnalyticsCountsSnapshot,
  IAnalyticsRepository,
} from './interfaces/IAnalyticsRepository.js';

interface DailyViewRow extends RowDataPacket {
  view_date: Date | string;
  views: number;
  unique_views: number;
}

interface TopPostRow extends RowDataPacket {
  id: number;
  title: string;
  slug: string;
  status: 'DRAFT' | 'PUBLISHED';
  views_count: number;
  period_views: number;
  published_at: Date | null;
}

interface ReferrerRow extends RowDataPacket {
  referrer_domain: string;
  views: number;
}

interface PostCountsRow extends RowDataPacket {
  total_posts: number;
  published_posts: number;
  draft_posts: number;
  total_views: number;
}

interface CommentCountsRow extends RowDataPacket {
  total_comments: number;
  pending_comments: number;
  approved_comments: number;
}

export class AnalyticsRepository implements IAnalyticsRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private formatDateOnly(value: Date | string): string {
    if (typeof value === 'string') {
      return value.slice(0, 10);
    }
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  public async recordDailyView(
    postId: number,
    viewDate: string,
    isUnique: boolean,
    referrerDomain?: string | null,
  ): Promise<void> {
    const uniqueIncrement = isUnique ? 1 : 0;
    await this.db.getPool().execute(
      `INSERT INTO post_views_daily (post_id, view_date, views, unique_views)
       VALUES (?, ?, 1, ?)
       ON DUPLICATE KEY UPDATE
         views = views + 1,
         unique_views = unique_views + VALUES(unique_views)`,
      [postId, viewDate, uniqueIncrement],
    );

    if (referrerDomain) {
      await this.db.getPool().execute(
        `INSERT INTO post_referrers (post_id, referrer_domain, view_date, views)
         VALUES (?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE views = views + 1`,
        [postId, referrerDomain.slice(0, 255), viewDate],
      );
    }
  }

  public async getDailyViews(
    startDate: string,
    endDate: string,
  ): Promise<IDailyViewPoint[]> {
    const [rows] = await this.db.getPool().execute<DailyViewRow[]>(
      `SELECT view_date,
              COALESCE(SUM(views), 0) AS views,
              COALESCE(SUM(unique_views), 0) AS unique_views
       FROM post_views_daily
       WHERE view_date >= ? AND view_date <= ?
       GROUP BY view_date
       ORDER BY view_date ASC`,
      [startDate, endDate],
    );

    return rows.map((row) => ({
      date: this.formatDateOnly(row.view_date),
      views: Number(row.views ?? 0),
      uniqueViews: Number(row.unique_views ?? 0),
    }));
  }

  public async getTopPosts(
    startDate: string,
    limit = 10,
  ): Promise<ITopPostAnalytics[]> {
    const safeLimit = Math.min(Math.max(1, limit), 50);
    const [rows] = await this.db.getPool().query<TopPostRow[]>(
      `SELECT p.id, p.title, p.slug, p.status, p.views_count, p.published_at,
              COALESCE(SUM(v.views), 0) AS period_views
       FROM posts p
       LEFT JOIN post_views_daily v
         ON v.post_id = p.id AND v.view_date >= ?
       GROUP BY p.id, p.title, p.slug, p.status, p.views_count, p.published_at
       ORDER BY period_views DESC, p.views_count DESC, p.id DESC
       LIMIT ?`,
      [startDate, safeLimit],
    );

    return rows.map((row) => ({
      id: Number(row.id),
      title: row.title,
      slug: row.slug,
      status: row.status,
      viewsCount: Number(row.views_count ?? 0),
      periodViews: Number(row.period_views ?? 0),
      publishedAt: row.published_at ? new Date(row.published_at) : null,
    }));
  }

  public async getTopReferrers(
    startDate: string,
    limit = 10,
  ): Promise<IReferrerAnalytics[]> {
    const safeLimit = Math.min(Math.max(1, limit), 50);
    const [rows] = await this.db.getPool().query<ReferrerRow[]>(
      `SELECT referrer_domain, COALESCE(SUM(views), 0) AS views
       FROM post_referrers
       WHERE view_date >= ?
       GROUP BY referrer_domain
       ORDER BY views DESC
       LIMIT ?`,
      [startDate, safeLimit],
    );

    return rows.map((row) => ({
      domain: row.referrer_domain,
      views: Number(row.views ?? 0),
    }));
  }

  public async getCountsSnapshot(): Promise<IAnalyticsCountsSnapshot> {
    const [postRows] = await this.db.getPool().query<PostCountsRow[]>(
      `SELECT COUNT(*) AS total_posts,
              SUM(CASE WHEN status = 'PUBLISHED' THEN 1 ELSE 0 END) AS published_posts,
              SUM(CASE WHEN status = 'DRAFT' THEN 1 ELSE 0 END) AS draft_posts,
              COALESCE(SUM(views_count), 0) AS total_views
       FROM posts`,
    );

    const [commentRows] = await this.db.getPool().query<CommentCountsRow[]>(
      `SELECT COUNT(*) AS total_comments,
              SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending_comments,
              SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) AS approved_comments
       FROM comments`,
    );

    const p = postRows[0];
    const c = commentRows[0];

    return {
      totalPosts: Number(p?.total_posts ?? 0),
      publishedPosts: Number(p?.published_posts ?? 0),
      draftPosts: Number(p?.draft_posts ?? 0),
      totalViews: Number(p?.total_views ?? 0),
      totalComments: Number(c?.total_comments ?? 0),
      pendingComments: Number(c?.pending_comments ?? 0),
      approvedComments: Number(c?.approved_comments ?? 0),
    };
  }
}
