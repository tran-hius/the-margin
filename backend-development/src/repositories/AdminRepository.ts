import { RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import { Admin } from '../entities/Admin.js';
import { IAdminRepository } from './interfaces/IAdminRepository.js';

interface AdminRow extends RowDataPacket {
  id: number;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

export class AdminRepository implements IAdminRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private mapRowToEntity(row: AdminRow): Admin {
    return new Admin({
      id: Number(row.id),
      email: row.email,
      passwordHash: row.password_hash,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }

  public async findById(id: number): Promise<Admin | null> {
    const [rows] = await this.db
      .getPool()
      .execute<AdminRow[]>(
        'SELECT id, email, password_hash, created_at, updated_at FROM admins WHERE id = ? LIMIT 1',
        [id],
      );

    if (rows.length === 0) {
      return null;
    }

    return this.mapRowToEntity(rows[0]);
  }

  public async findByEmail(email: string): Promise<Admin | null> {
    const [rows] = await this.db
      .getPool()
      .execute<AdminRow[]>(
        'SELECT id, email, password_hash, created_at, updated_at FROM admins WHERE email = ? LIMIT 1',
        [email.toLowerCase().trim()],
      );

    if (rows.length === 0) {
      return null;
    }

    return this.mapRowToEntity(rows[0]);
  }

  public async updateCredentials(
    id: number,
    data: { email: string; passwordHash: string },
  ): Promise<Admin | null> {
    await this.db
      .getPool()
      .execute(
        'UPDATE admins SET email = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [data.email.toLowerCase().trim(), data.passwordHash, id],
      );

    return this.findById(id);
  }
}
