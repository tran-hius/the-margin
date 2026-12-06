import { RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';

export const REACTION_TYPES = ['CLAP', 'INSIGHTFUL'] as const;
export type ReactionType = (typeof REACTION_TYPES)[number];
export type ReactionCounts = Record<ReactionType, number>;

interface IdRow extends RowDataPacket {
  id: number;
}

interface ReactionRow extends RowDataPacket {
  reaction: ReactionType;
  total: number;
}

export class ReactionRepository {
  private readonly db: Database;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  public async findPublishedPostId(slug: string): Promise<number | null> {
    const [rows] = await this.db
      .getPool()
      .execute<IdRow[]>(
        "SELECT id FROM posts WHERE slug = ? AND status = 'PUBLISHED' LIMIT 1",
        [slug],
      );
    return rows[0] ? Number(rows[0].id) : null;
  }

  public async getCounts(postId: number): Promise<ReactionCounts> {
    const [rows] = await this.db
      .getPool()
      .execute<ReactionRow[]>(
        'SELECT reaction, total FROM post_reactions WHERE post_id = ?',
        [postId],
      );
    const counts: ReactionCounts = { CLAP: 0, INSIGHTFUL: 0 };
    for (const row of rows) {
      if (row.reaction in counts) counts[row.reaction] = Number(row.total);
    }
    return counts;
  }

  public async increment(
    postId: number,
    reaction: ReactionType,
  ): Promise<void> {
    await this.db.getPool().execute(
      `INSERT INTO post_reactions (post_id, reaction, total)
       VALUES (?, ?, 1)
       ON DUPLICATE KEY UPDATE total = total + 1`,
      [postId, reaction],
    );
  }
}
