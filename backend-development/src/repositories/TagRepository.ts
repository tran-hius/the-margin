import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import { Tag } from '../entities/Tag.js';
import { ITagRepository } from './interfaces/ITagRepository.js';

interface TagRow extends RowDataPacket {
  id: number;
  name: string;
  slug: string;
  created_at: Date;
  updated_at: Date;
}

export class TagRepository implements ITagRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private mapRow(row: TagRow): Tag {
    return new Tag({
      id: Number(row.id),
      name: row.name,
      slug: row.slug,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }

  public async findAll(): Promise<Tag[]> {
    const [rows] = await this.db
      .getPool()
      .execute<TagRow[]>(
        'SELECT id, name, slug, created_at, updated_at FROM tags ORDER BY name ASC',
      );
    return rows.map((row) => this.mapRow(row));
  }

  public async findById(id: number): Promise<Tag | null> {
    const [rows] = await this.db
      .getPool()
      .execute<TagRow[]>(
        'SELECT id, name, slug, created_at, updated_at FROM tags WHERE id = ? LIMIT 1',
        [id],
      );
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  public async findBySlug(slug: string): Promise<Tag | null> {
    const [rows] = await this.db
      .getPool()
      .execute<TagRow[]>(
        'SELECT id, name, slug, created_at, updated_at FROM tags WHERE slug = ? LIMIT 1',
        [slug],
      );
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  public async findByName(name: string): Promise<Tag | null> {
    const [rows] = await this.db
      .getPool()
      .execute<TagRow[]>(
        'SELECT id, name, slug, created_at, updated_at FROM tags WHERE name = ? LIMIT 1',
        [name],
      );
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  public async findByIds(ids: number[]): Promise<Tag[]> {
    if (ids.length === 0) {
      return [];
    }
    const placeholders = ids.map(() => '?').join(', ');
    const [rows] = await this.db
      .getPool()
      .execute<TagRow[]>(
        `SELECT id, name, slug, created_at, updated_at FROM tags WHERE id IN (${placeholders})`,
        ids,
      );
    return rows.map((row) => this.mapRow(row));
  }

  public async create(data: { name: string; slug: string }): Promise<Tag> {
    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>('INSERT INTO tags (name, slug) VALUES (?, ?)', [
        data.name,
        data.slug,
      ]);
    const created = await this.findById(Number(result.insertId));
    if (!created) {
      throw new Error('Failed to retrieve newly created tag');
    }
    return created;
  }

  public async update(
    id: number,
    data: { name: string; slug: string },
  ): Promise<Tag | null> {
    await this.db
      .getPool()
      .execute<ResultSetHeader>(
        'UPDATE tags SET name = ?, slug = ? WHERE id = ?',
        [data.name, data.slug, id],
      );
    return this.findById(id);
  }

  public async delete(id: number): Promise<boolean> {
    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>('DELETE FROM tags WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}
