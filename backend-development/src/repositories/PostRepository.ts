import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import { Post } from '../entities/Post.js';
import { ICategoryProps } from '../interfaces/category.interface.js';
import { ITagProps } from '../interfaces/tag.interface.js';
import { PaginatedResult } from '../types/api.types.js';
import { PostQueryFilter, PostStatus } from '../types/post.types.js';
import {
  IPostCreatePersistence,
  IPostRepository,
  IPostUpdatePersistence,
} from './interfaces/IPostRepository.js';

interface PostRow extends RowDataPacket {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  cover_image_public_id: string | null;
  status: PostStatus;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface PostCategoryJoinRow extends RowDataPacket {
  post_id: number;
  id: number;
  name: string;
  slug: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

interface PostTagJoinRow extends RowDataPacket {
  post_id: number;
  id: number;
  name: string;
  slug: string;
  created_at: Date;
  updated_at: Date;
}

export class PostRepository implements IPostRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private async hydrateRelations(rows: PostRow[]): Promise<Post[]> {
    if (rows.length === 0) {
      return [];
    }

    const postIds = rows.map((r) => Number(r.id));
    const placeholders = postIds.map(() => '?').join(', ');

    const [categoryRows] = await this.db
      .getPool()
      .execute<PostCategoryJoinRow[]>(
        `SELECT pc.post_id, c.id, c.name, c.slug, c.description, c.created_at, c.updated_at
         FROM post_categories pc
         INNER JOIN categories c ON c.id = pc.category_id
         WHERE pc.post_id IN (${placeholders})
         ORDER BY c.name ASC`,
        postIds,
      );

    const [tagRows] = await this.db.getPool().execute<PostTagJoinRow[]>(
      `SELECT pt.post_id, t.id, t.name, t.slug, t.created_at, t.updated_at
         FROM post_tags pt
         INNER JOIN tags t ON t.id = pt.tag_id
         WHERE pt.post_id IN (${placeholders})
         ORDER BY t.name ASC`,
      postIds,
    );

    const categoriesByPost = new Map<number, ICategoryProps[]>();
    for (const row of categoryRows) {
      const postId = Number(row.post_id);
      const list = categoriesByPost.get(postId) ?? [];
      list.push({
        id: Number(row.id),
        name: row.name,
        slug: row.slug,
        description: row.description,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
      });
      categoriesByPost.set(postId, list);
    }

    const tagsByPost = new Map<number, ITagProps[]>();
    for (const row of tagRows) {
      const postId = Number(row.post_id);
      const list = tagsByPost.get(postId) ?? [];
      list.push({
        id: Number(row.id),
        name: row.name,
        slug: row.slug,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
      });
      tagsByPost.set(postId, list);
    }

    return rows.map((row) => {
      const id = Number(row.id);
      return new Post({
        id,
        title: row.title,
        slug: row.slug,
        excerpt: row.excerpt,
        content: row.content,
        coverImage: row.cover_image,
        coverImagePublicId: row.cover_image_public_id ?? null,
        status: row.status,
        publishedAt: row.published_at ? new Date(row.published_at) : null,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        categories: categoriesByPost.get(id) ?? [],
        tags: tagsByPost.get(id) ?? [],
      });
    });
  }

  public async findMany(
    filter: PostQueryFilter,
  ): Promise<PaginatedResult<Post>> {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filter.status) {
      conditions.push('p.status = ?');
      params.push(filter.status);
    }

    if (filter.search) {
      const keyword = `%${filter.search.trim()}%`;
      conditions.push(
        '(p.title LIKE ? OR p.excerpt LIKE ? OR p.content LIKE ?)',
      );
      params.push(keyword, keyword, keyword);
    }

    if (filter.categoryId) {
      conditions.push(
        'EXISTS (SELECT 1 FROM post_categories pc WHERE pc.post_id = p.id AND pc.category_id = ?)',
      );
      params.push(filter.categoryId);
    }

    if (filter.categorySlug) {
      conditions.push(
        'EXISTS (SELECT 1 FROM post_categories pc INNER JOIN categories c ON c.id = pc.category_id WHERE pc.post_id = p.id AND c.slug = ?)',
      );
      params.push(filter.categorySlug);
    }

    if (filter.tagId) {
      conditions.push(
        'EXISTS (SELECT 1 FROM post_tags pt WHERE pt.post_id = p.id AND pt.tag_id = ?)',
      );
      params.push(filter.tagId);
    }

    if (filter.tagSlug) {
      conditions.push(
        'EXISTS (SELECT 1 FROM post_tags pt INNER JOIN tags t ON t.id = pt.tag_id WHERE pt.post_id = p.id AND t.slug = ?)',
      );
      params.push(filter.tagSlug);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const allowedSortColumns: Record<string, string> = {
      created_at: 'p.created_at',
      published_at: 'p.published_at',
      title: 'p.title',
    };

    const sortColumn =
      allowedSortColumns[filter.sortBy ?? 'created_at'] ?? 'p.created_at';
    const sortDirection = filter.sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const countSql = `SELECT COUNT(*) AS total FROM posts p ${whereClause}`;
    const [countRows] = await this.db
      .getPool()
      .execute<CountRow[]>(countSql, params);
    const total = Number(countRows[0]?.total ?? 0);

    const offset = (filter.page - 1) * filter.limit;
    const dataSql = `
      SELECT p.id, p.title, p.slug, p.excerpt, p.content, p.cover_image,
             p.cover_image_public_id, p.status, p.published_at, p.created_at, p.updated_at
      FROM posts p
      ${whereClause}
      ORDER BY ${sortColumn} ${sortDirection}, p.id DESC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await this.db
      .getPool()
      .query<PostRow[]>(dataSql, [...params, filter.limit, offset]);

    const items = await this.hydrateRelations(rows);

    return {
      items,
      pagination: {
        page: filter.page,
        limit: filter.limit,
        total,
        totalPages: Math.ceil(total / filter.limit) || 1,
      },
    };
  }

  public async findById(id: number): Promise<Post | null> {
    const [rows] = await this.db.getPool().execute<PostRow[]>(
      `SELECT id, title, slug, excerpt, content, cover_image,
                cover_image_public_id, status, published_at, created_at, updated_at
         FROM posts WHERE id = ? LIMIT 1`,
      [id],
    );

    const hydrated = await this.hydrateRelations(rows);
    return hydrated[0] ?? null;
  }

  public async findBySlug(
    slug: string,
    onlyPublished = false,
  ): Promise<Post | null> {
    const query = onlyPublished
      ? `SELECT id, title, slug, excerpt, content, cover_image,
                cover_image_public_id, status, published_at, created_at, updated_at
         FROM posts WHERE slug = ? AND status = 'PUBLISHED' LIMIT 1`
      : `SELECT id, title, slug, excerpt, content, cover_image,
                cover_image_public_id, status, published_at, created_at, updated_at
         FROM posts WHERE slug = ? LIMIT 1`;

    const [rows] = await this.db.getPool().execute<PostRow[]>(query, [slug]);
    const hydrated = await this.hydrateRelations(rows);
    return hydrated[0] ?? null;
  }

  public async create(data: IPostCreatePersistence): Promise<Post> {
    const postId = await this.db.withTransaction(async (connection) => {
      const [result] = await connection.execute<ResultSetHeader>(
        `INSERT INTO posts (title, slug, excerpt, content, cover_image, cover_image_public_id, status, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.title,
          data.slug,
          data.excerpt,
          data.content,
          data.coverImage,
          data.coverImagePublicId,
          data.status,
          data.publishedAt,
        ],
      );

      const newPostId = Number(result.insertId);

      const uniqueCategoryIds = [...new Set(data.categoryIds)];
      for (const categoryId of uniqueCategoryIds) {
        await connection.execute(
          'INSERT INTO post_categories (post_id, category_id) VALUES (?, ?)',
          [newPostId, categoryId],
        );
      }

      const uniqueTagIds = [...new Set(data.tagIds)];
      for (const tagId of uniqueTagIds) {
        await connection.execute(
          'INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)',
          [newPostId, tagId],
        );
      }

      return newPostId;
    });

    const created = await this.findById(postId);
    if (!created) {
      throw new Error('Failed to load newly created post');
    }
    return created;
  }

  public async update(
    id: number,
    data: IPostUpdatePersistence,
  ): Promise<Post | null> {
    await this.db.withTransaction(async (connection) => {
      await connection.execute<ResultSetHeader>(
        `UPDATE posts
         SET title = ?, slug = ?, excerpt = ?, content = ?, cover_image = ?,
             cover_image_public_id = ?, status = ?, published_at = ?
         WHERE id = ?`,
        [
          data.title,
          data.slug,
          data.excerpt,
          data.content,
          data.coverImage,
          data.coverImagePublicId,
          data.status,
          data.publishedAt,
          id,
        ],
      );

      if (data.categoryIds !== undefined) {
        await connection.execute(
          'DELETE FROM post_categories WHERE post_id = ?',
          [id],
        );
        const uniqueCategoryIds = [...new Set(data.categoryIds)];
        for (const categoryId of uniqueCategoryIds) {
          await connection.execute(
            'INSERT INTO post_categories (post_id, category_id) VALUES (?, ?)',
            [id, categoryId],
          );
        }
      }

      if (data.tagIds !== undefined) {
        await connection.execute('DELETE FROM post_tags WHERE post_id = ?', [
          id,
        ]);
        const uniqueTagIds = [...new Set(data.tagIds)];
        for (const tagId of uniqueTagIds) {
          await connection.execute(
            'INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)',
            [id, tagId],
          );
        }
      }
    });

    return this.findById(id);
  }

  public async updateStatus(
    id: number,
    status: PostStatus,
    publishedAt: Date | null,
  ): Promise<Post | null> {
    await this.db
      .getPool()
      .execute<ResultSetHeader>(
        'UPDATE posts SET status = ?, published_at = ? WHERE id = ?',
        [status, publishedAt, id],
      );
    return this.findById(id);
  }

  public async delete(id: number): Promise<boolean> {
    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>('DELETE FROM posts WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}
