import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import { Category } from '../entities/Category.js';
import { ICategoryRepository } from './interfaces/ICategoryRepository.js';

interface CategoryRow extends RowDataPacket {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

interface CountRow extends RowDataPacket {
  total: number;
}

export class CategoryRepository implements ICategoryRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private mapRow(row: CategoryRow): Category {
    return new Category({
      id: Number(row.id),
      name: row.name,
      slug: row.slug,
      description: row.description,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }

  public async findAll(): Promise<Category[]> {
    const [rows] = await this.db
      .getPool()
      .execute<CategoryRow[]>(
        'SELECT id, name, slug, description, created_at, updated_at FROM categories ORDER BY name ASC',
      );
    return rows.map((row) => this.mapRow(row));
  }

  public async findById(id: number): Promise<Category | null> {
    const [rows] = await this.db
      .getPool()
      .execute<CategoryRow[]>(
        'SELECT id, name, slug, description, created_at, updated_at FROM categories WHERE id = ? LIMIT 1',
        [id],
      );
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  public async findBySlug(slug: string): Promise<Category | null> {
    const [rows] = await this.db
      .getPool()
      .execute<CategoryRow[]>(
        'SELECT id, name, slug, description, created_at, updated_at FROM categories WHERE slug = ? LIMIT 1',
        [slug],
      );
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  public async findByName(name: string): Promise<Category | null> {
    const [rows] = await this.db
      .getPool()
      .execute<CategoryRow[]>(
        'SELECT id, name, slug, description, created_at, updated_at FROM categories WHERE name = ? LIMIT 1',
        [name],
      );
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  public async findByIds(ids: number[]): Promise<Category[]> {
    if (ids.length === 0) {
      return [];
    }
    const placeholders = ids.map(() => '?').join(', ');
    const [rows] = await this.db
      .getPool()
      .execute<CategoryRow[]>(
        `SELECT id, name, slug, description, created_at, updated_at FROM categories WHERE id IN (${placeholders})`,
        ids,
      );
    return rows.map((row) => this.mapRow(row));
  }

  public async create(data: {
    name: string;
    slug: string;
    description: string | null;
  }): Promise<Category> {
    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>(
        'INSERT INTO categories (name, slug, description) VALUES (?, ?, ?)',
        [data.name, data.slug, data.description],
      );
    const created = await this.findById(Number(result.insertId));
    if (!created) {
      throw new Error('Failed to retrieve newly created category');
    }
    return created;
  }

  public async update(
    id: number,
    data: { name: string; slug: string; description: string | null },
  ): Promise<Category | null> {
    await this.db
      .getPool()
      .execute<ResultSetHeader>(
        'UPDATE categories SET name = ?, slug = ?, description = ? WHERE id = ?',
        [data.name, data.slug, data.description, id],
      );
    return this.findById(id);
  }

  public async delete(id: number): Promise<boolean> {
    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>('DELETE FROM categories WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }

  public async countPostsByCategoryId(categoryId: number): Promise<number> {
    const [rows] = await this.db
      .getPool()
      .execute<CountRow[]>(
        'SELECT COUNT(*) AS total FROM post_categories WHERE category_id = ?',
        [categoryId],
      );
    return Number(rows[0]?.total ?? 0);
  }
}
