import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import {
  CampaignStatus,
  INewsletterCampaignProps,
  ISubscriberInternalProps,
  ISubscriberProps,
  ISubscriberQueryFilter,
  ISubscriberStatusCounts,
  SubscriberStatus,
} from '../interfaces/newsletter.interface.js';
import { PaginatedResult } from '../types/api.types.js';

interface SubscriberRow extends RowDataPacket {
  id: number;
  email: string;
  status: SubscriberStatus;
  confirm_token: string | null;
  unsubscribe_token: string;
  locale: string;
  confirmed_at: Date | null;
  unsubscribed_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface StatusCountRow extends RowDataPacket {
  status: SubscriberStatus;
  count: number;
}

interface CampaignRow extends RowDataPacket {
  id: number;
  post_id: number | null;
  subject: string;
  preview_text: string | null;
  status: CampaignStatus;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
  sent_at: Date | null;
  created_at: Date;
}

export class NewsletterRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private mapSubscriber(row: SubscriberRow): ISubscriberInternalProps {
    return {
      id: Number(row.id),
      email: row.email,
      status: row.status,
      confirmToken: row.confirm_token,
      unsubscribeToken: row.unsubscribe_token,
      locale: row.locale || 'vi',
      confirmedAt: row.confirmed_at ? new Date(row.confirmed_at) : null,
      unsubscribedAt: row.unsubscribed_at
        ? new Date(row.unsubscribed_at)
        : null,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  private toPublicSubscriber(row: SubscriberRow): ISubscriberProps {
    const s = this.mapSubscriber(row);
    return {
      id: s.id,
      email: s.email,
      status: s.status,
      locale: s.locale,
      confirmedAt: s.confirmedAt,
      unsubscribedAt: s.unsubscribedAt,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    };
  }

  private mapCampaign(row: CampaignRow): INewsletterCampaignProps {
    return {
      id: Number(row.id),
      postId: row.post_id ? Number(row.post_id) : null,
      subject: row.subject,
      previewText: row.preview_text,
      status: row.status,
      totalRecipients: Number(row.total_recipients),
      sentCount: Number(row.sent_count),
      failedCount: Number(row.failed_count),
      sentAt: row.sent_at ? new Date(row.sent_at) : null,
      createdAt: new Date(row.created_at),
    };
  }

  public async findByEmail(
    email: string,
  ): Promise<ISubscriberInternalProps | null> {
    const [rows] = await this.db
      .getPool()
      .execute<SubscriberRow[]>(
        'SELECT * FROM subscribers WHERE email = ? LIMIT 1',
        [email],
      );
    return rows[0] ? this.mapSubscriber(rows[0]) : null;
  }

  public async findByConfirmToken(
    token: string,
  ): Promise<ISubscriberInternalProps | null> {
    const [rows] = await this.db
      .getPool()
      .execute<SubscriberRow[]>(
        'SELECT * FROM subscribers WHERE confirm_token = ? LIMIT 1',
        [token],
      );
    return rows[0] ? this.mapSubscriber(rows[0]) : null;
  }

  public async findByUnsubscribeToken(
    token: string,
  ): Promise<ISubscriberInternalProps | null> {
    const [rows] = await this.db
      .getPool()
      .execute<SubscriberRow[]>(
        'SELECT * FROM subscribers WHERE unsubscribe_token = ? LIMIT 1',
        [token],
      );
    return rows[0] ? this.mapSubscriber(rows[0]) : null;
  }

  public async upsertPendingSubscriber(data: {
    email: string;
    confirmToken: string;
    unsubscribeToken: string;
    locale: string;
  }): Promise<ISubscriberInternalProps> {
    await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO subscribers (email, status, confirm_token, unsubscribe_token, locale)
       VALUES (?, 'PENDING', ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         status = 'PENDING',
         confirm_token = VALUES(confirm_token),
         unsubscribe_token = VALUES(unsubscribe_token),
         locale = VALUES(locale),
         unsubscribed_at = NULL`,
      [data.email, data.confirmToken, data.unsubscribeToken, data.locale],
    );
    const saved = await this.findByEmail(data.email);
    if (!saved) throw new Error('Failed to load subscriber');
    return saved;
  }

  public async confirmById(id: number): Promise<void> {
    await this.db.getPool().execute(
      `UPDATE subscribers
       SET status = 'ACTIVE', confirm_token = NULL, confirmed_at = NOW(), unsubscribed_at = NULL
       WHERE id = ?`,
      [id],
    );
  }

  public async unsubscribeById(id: number): Promise<void> {
    await this.db.getPool().execute(
      `UPDATE subscribers
       SET status = 'UNSUBSCRIBED', confirm_token = NULL, unsubscribed_at = NOW()
       WHERE id = ?`,
      [id],
    );
  }

  public async deleteById(id: number): Promise<boolean> {
    const [res] = await this.db
      .getPool()
      .execute<ResultSetHeader>('DELETE FROM subscribers WHERE id = ?', [id]);
    return res.affectedRows > 0;
  }

  public async listSubscribers(
    filter: ISubscriberQueryFilter,
  ): Promise<PaginatedResult<ISubscriberProps>> {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filter.status) {
      conditions.push('status = ?');
      params.push(filter.status);
    }
    if (filter.search) {
      conditions.push('email LIKE ?');
      params.push(`%${filter.search}%`);
    }

    const where =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [countRows] = await this.db
      .getPool()
      .execute<CountRow[]>(
        `SELECT COUNT(*) AS total FROM subscribers ${where}`,
        params,
      );
    const total = Number(countRows[0]?.total ?? 0);
    const offset = (filter.page - 1) * filter.limit;

    const [rows] = await this.db
      .getPool()
      .query<SubscriberRow[]>(
        `SELECT * FROM subscribers ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
        [...params, filter.limit, offset],
      );

    return {
      items: rows.map((r) => this.toPublicSubscriber(r)),
      pagination: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit) || 1,
      },
    };
  }

  public async countByStatus(): Promise<ISubscriberStatusCounts> {
    const [rows] = await this.db
      .getPool()
      .query<StatusCountRow[]>(
        'SELECT status, COUNT(*) AS count FROM subscribers GROUP BY status',
      );
    const counts: ISubscriberStatusCounts = {
      total: 0,
      active: 0,
      pending: 0,
      unsubscribed: 0,
    };
    for (const row of rows) {
      const c = Number(row.count);
      counts.total += c;
      if (row.status === 'ACTIVE') counts.active = c;
      if (row.status === 'PENDING') counts.pending = c;
      if (row.status === 'UNSUBSCRIBED') counts.unsubscribed = c;
    }
    return counts;
  }

  public async findAllActive(): Promise<ISubscriberInternalProps[]> {
    const [rows] = await this.db
      .getPool()
      .query<SubscriberRow[]>(
        "SELECT * FROM subscribers WHERE status = 'ACTIVE' ORDER BY id ASC",
      );
    return rows.map((r) => this.mapSubscriber(r));
  }

  public async findAllForExport(): Promise<ISubscriberProps[]> {
    const [rows] = await this.db
      .getPool()
      .query<SubscriberRow[]>(
        'SELECT * FROM subscribers ORDER BY created_at DESC',
      );
    return rows.map((r) => this.toPublicSubscriber(r));
  }

  public async createCampaign(data: {
    postId: number | null;
    subject: string;
    previewText: string | null;
    htmlBody: string;
    totalRecipients: number;
  }): Promise<INewsletterCampaignProps> {
    const [res] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO newsletter_campaigns (post_id, subject, preview_text, html_body, status, total_recipients)
       VALUES (?, ?, ?, ?, 'QUEUED', ?)`,
      [
        data.postId,
        data.subject,
        data.previewText,
        data.htmlBody,
        data.totalRecipients,
      ],
    );
    const [rows] = await this.db
      .getPool()
      .execute<CampaignRow[]>(
        'SELECT id, post_id, subject, preview_text, status, total_recipients, sent_count, failed_count, sent_at, created_at FROM newsletter_campaigns WHERE id = ? LIMIT 1',
        [res.insertId],
      );
    if (!rows[0]) throw new Error('Failed to load created campaign');
    return this.mapCampaign(rows[0]);
  }

  public async updateCampaignStatus(
    id: number,
    data: {
      status: CampaignStatus;
      sentCount?: number;
      failedCount?: number;
      markSentAt?: boolean;
    },
  ): Promise<void> {
    await this.db.getPool().execute(
      `UPDATE newsletter_campaigns
       SET status = ?,
           sent_count = COALESCE(?, sent_count),
           failed_count = COALESCE(?, failed_count),
           sent_at = CASE WHEN ? THEN NOW() ELSE sent_at END
       WHERE id = ?`,
      [
        data.status,
        data.sentCount ?? null,
        data.failedCount ?? null,
        data.markSentAt ? 1 : 0,
        id,
      ],
    );
  }

  public async listCampaigns(limit = 20): Promise<INewsletterCampaignProps[]> {
    const [rows] = await this.db
      .getPool()
      .query<CampaignRow[]>(
        'SELECT id, post_id, subject, preview_text, status, total_recipients, sent_count, failed_count, sent_at, created_at FROM newsletter_campaigns ORDER BY created_at DESC, id DESC LIMIT ?',
        [Math.min(Math.max(1, limit), 100)],
      );
    return rows.map((r) => this.mapCampaign(r));
  }
}
