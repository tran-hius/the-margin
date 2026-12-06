import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import { Comment } from '../entities/Comment.js';
import {
  CommentStatus,
  ICommentQueryFilter,
  ICommentStatusCounts,
} from '../interfaces/comment.interface.js';
import { PaginatedResult } from '../types/api.types.js';
import {
  ICommentCreatePersistence,
  ICommentRepository,
} from './interfaces/ICommentRepository.js';

interface CommentRow extends RowDataPacket {
  id: number;
  post_id: number;
  parent_id: number | null;
  author_name: string;
  author_email: string;
  author_avatar: string | null;
  content: string;
  status: CommentStatus;
  is_admin_reply: number | boolean;
  ip_hash: string | null;
  user_agent: string | null;
  post_title?: string;
  post_slug?: string;
  created_at: Date;
  updated_at: Date;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface StatusCountRow extends RowDataPacket {
  status: CommentStatus;
  total: number;
}

export class CommentRepository implements ICommentRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private mapRow(row: CommentRow): Comment {
    return new Comment({
      id: Number(row.id),
      postId: Number(row.post_id),
      parentId:
        row.parent_id !== null && row.parent_id !== undefined
          ? Number(row.parent_id)
          : null,
      authorName: row.author_name,
      authorEmail: row.author_email,
      authorAvatar: row.author_avatar ?? null,
      content: row.content,
      status: row.status,
      isAdminReply: Boolean(row.is_admin_reply),
      ipHash: row.ip_hash ?? null,
      userAgent: row.user_agent ?? null,
      postTitle: row.post_title,
      postSlug: row.post_slug,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }

  public async findApprovedByPostId(postId: number): Promise<Comment[]> {
    const [rows] = await this.db.getPool().execute<CommentRow[]>(
      `SELECT id, post_id, parent_id, author_name, author_email, author_avatar,
              content, status, is_admin_reply, ip_hash, user_agent,
              created_at, updated_at
       FROM comments
       WHERE post_id = ? AND status = 'APPROVED'
       ORDER BY created_at ASC, id ASC`,
      [postId],
    );
    return rows.map((row) => this.mapRow(row));
  }

  public async findMany(
    filter: ICommentQueryFilter,
  ): Promise<PaginatedResult<Comment>> {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filter.status) {
      conditions.push('c.status = ?');
      params.push(filter.status);
    }

    if (filter.postId) {
      conditions.push('c.post_id = ?');
      params.push(filter.postId);
    }

    if (filter.search && filter.search.trim()) {
      const keyword = `%${filter.search.trim()}%`;
      conditions.push(
        '(c.author_name LIKE ? OR c.author_email LIKE ? OR c.content LIKE ? OR p.title LIKE ?)',
      );
      params.push(keyword, keyword, keyword, keyword);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countSql = `
      SELECT COUNT(*) AS total
      FROM comments c
      LEFT JOIN posts p ON p.id = c.post_id
      ${whereClause}
    `;
    const [countRows] = await this.db
      .getPool()
      .execute<CountRow[]>(countSql, params);
    const total = Number(countRows[0]?.total ?? 0);

    const offset = (filter.page - 1) * filter.limit;
    const dataSql = `
      SELECT c.id, c.post_id, c.parent_id, c.author_name, c.author_email,
             c.author_avatar, c.content, c.status, c.is_admin_reply,
             c.ip_hash, c.user_agent, c.created_at, c.updated_at,
             p.title AS post_title, p.slug AS post_slug
      FROM comments c
      LEFT JOIN posts p ON p.id = c.post_id
      ${whereClause}
      ORDER BY c.created_at DESC, c.id DESC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await this.db
      .getPool()
      .query<CommentRow[]>(dataSql, [...params, filter.limit, offset]);

    return {
      items: rows.map((row) => this.mapRow(row)),
      pagination: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit) || 1,
      },
    };
  }

  public async countByStatus(): Promise<ICommentStatusCounts> {
    const [rows] = await this.db
      .getPool()
      .query<StatusCountRow[]>(
        'SELECT status, COUNT(*) AS total FROM comments GROUP BY status',
      );

    const counts: ICommentStatusCounts = {
      total: 0,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      SPAM: 0,
    };

    for (const row of rows) {
      const n = Number(row.total ?? 0);
      counts[row.status] = n;
      counts.total += n;
    }

    return counts;
  }

  public async findById(id: number): Promise<Comment | null> {
    const [rows] = await this.db.getPool().execute<CommentRow[]>(
      `SELECT c.id, c.post_id, c.parent_id, c.author_name, c.author_email,
              c.author_avatar, c.content, c.status, c.is_admin_reply,
              c.ip_hash, c.user_agent, c.created_at, c.updated_at,
              p.title AS post_title, p.slug AS post_slug
       FROM comments c
       LEFT JOIN posts p ON p.id = c.post_id
       WHERE c.id = ? LIMIT 1`,
      [id],
    );
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  public async create(data: ICommentCreatePersistence): Promise<Comment> {
    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO comments (
         post_id, parent_id, author_name, author_email, author_avatar,
         content, status, is_admin_reply, ip_hash, user_agent
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.postId,
        data.parentId,
        data.authorName,
        data.authorEmail,
        data.authorAvatar,
        data.content,
        data.status,
        data.isAdminReply ? 1 : 0,
        data.ipHash,
        data.userAgent,
      ],
    );

    const created = await this.findById(Number(result.insertId));
    if (!created) {
      throw new Error('Failed to load newly created comment');
    }
    return created;
  }

  public async updateStatus(
    id: number,
    status: CommentStatus,
  ): Promise<Comment | null> {
    await this.db
      .getPool()
      .execute<ResultSetHeader>('UPDATE comments SET status = ? WHERE id = ?', [
        status,
        id,
      ]);
    return this.findById(id);
  }

  public async bulkUpdateStatus(
    ids: number[],
    status: CommentStatus,
  ): Promise<number> {
    if (ids.length === 0) return 0;
    const placeholders = ids.map(() => '?').join(', ');
    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>(
        `UPDATE comments SET status = ? WHERE id IN (${placeholders})`,
        [status, ...ids],
      );
    return result.affectedRows;
  }

  public async delete(id: number): Promise<boolean> {
    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>('DELETE FROM comments WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  public async bulkDelete(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const placeholders = ids.map(() => '?').join(', ');
    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>(
        `DELETE FROM comments WHERE id IN (${placeholders})`,
        ids,
      );
    return result.affectedRows;
  }
}
