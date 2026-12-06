import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import { AuditLog } from '../entities/AuditLog.js';
import {
  IAuditLogQueryFilter,
  ICreateAuditLogDto,
} from '../interfaces/audit-log.interface.js';
import { PaginatedResult } from '../types/api.types.js';
import { IAuditLogRepository } from './interfaces/IAuditLogRepository.js';

interface AuditLogRow extends RowDataPacket {
  id: number;
  admin_id: number | null;
  admin_email?: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata_json: string | Record<string, unknown> | null;
  ip_address: string | null;
  created_at: Date;
}

interface CountRow extends RowDataPacket {
  total: number;
}

export class AuditLogRepository implements IAuditLogRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private parseMetadata(
    raw: string | Record<string, unknown> | null,
  ): Record<string, unknown> | null {
    if (!raw) return null;
    if (typeof raw === 'object') return raw;
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  private mapRow(row: AuditLogRow): AuditLog {
    return new AuditLog({
      id: Number(row.id),
      adminId:
        row.admin_id !== null && row.admin_id !== undefined
          ? Number(row.admin_id)
          : null,
      adminEmail: row.admin_email ?? null,
      action: row.action,
      entityType: row.entity_type,
      entityId: row.entity_id ?? null,
      metadata: this.parseMetadata(row.metadata_json),
      ipAddress: row.ip_address ?? null,
      createdAt: new Date(row.created_at),
    });
  }

  public async create(data: ICreateAuditLogDto): Promise<AuditLog> {
    const entityId =
      data.entityId !== undefined && data.entityId !== null
        ? String(data.entityId)
        : null;
    const metadataJson = data.metadata ? JSON.stringify(data.metadata) : null;

    const [result] = await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO audit_logs (admin_id, action, entity_type, entity_id, metadata_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.adminId ?? null,
        data.action,
        data.entityType,
        entityId,
        metadataJson,
        data.ipAddress ?? null,
      ],
    );

    const [rows] = await this.db.getPool().execute<AuditLogRow[]>(
      `SELECT l.id, l.admin_id, a.email AS admin_email, l.action, l.entity_type,
              l.entity_id, l.metadata_json, l.ip_address, l.created_at
       FROM audit_logs l
       LEFT JOIN admins a ON a.id = l.admin_id
       WHERE l.id = ? LIMIT 1`,
      [result.insertId],
    );

    if (!rows[0]) {
      throw new Error('Failed to load newly created audit log');
    }
    return this.mapRow(rows[0]);
  }

  public async findRecent(limit = 20): Promise<AuditLog[]> {
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const [rows] = await this.db.getPool().query<AuditLogRow[]>(
      `SELECT l.id, l.admin_id, a.email AS admin_email, l.action, l.entity_type,
              l.entity_id, l.metadata_json, l.ip_address, l.created_at
       FROM audit_logs l
       LEFT JOIN admins a ON a.id = l.admin_id
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT ?`,
      [safeLimit],
    );
    return rows.map((row) => this.mapRow(row));
  }

  public async findMany(
    filter: IAuditLogQueryFilter,
  ): Promise<PaginatedResult<AuditLog>> {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filter.action) {
      conditions.push('l.action = ?');
      params.push(filter.action);
    }
    if (filter.entityType) {
      conditions.push('l.entity_type = ?');
      params.push(filter.entityType);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRows] = await this.db
      .getPool()
      .execute<CountRow[]>(
        `SELECT COUNT(*) AS total FROM audit_logs l ${whereClause}`,
        params,
      );
    const total = Number(countRows[0]?.total ?? 0);

    const offset = (filter.page - 1) * filter.limit;
    const [rows] = await this.db.getPool().query<AuditLogRow[]>(
      `SELECT l.id, l.admin_id, a.email AS admin_email, l.action, l.entity_type,
              l.entity_id, l.metadata_json, l.ip_address, l.created_at
       FROM audit_logs l
       LEFT JOIN admins a ON a.id = l.admin_id
       ${whereClause}
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT ? OFFSET ?`,
      [...params, filter.limit, offset],
    );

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
}
