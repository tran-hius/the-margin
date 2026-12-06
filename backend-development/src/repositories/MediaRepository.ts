import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import {
  ICreateMediaAssetDto,
  IMediaAssetProps,
} from '../interfaces/upload.interface.js';

interface MediaAssetRow extends RowDataPacket {
  id: number;
  public_id: string;
  name: string;
  url: string;
  size_label: string;
  dimensions_label: string;
  mime_type: string;
  bytes: number;
  width: number;
  height: number;
  created_at: Date;
}

interface CountRow extends RowDataPacket {
  total: number;
}

const DEFAULT_MEDIA_SEED: ICreateMediaAssetDto[] = [
  {
    publicId: 'seed-swiss-archive-specimen',
    name: 'swiss-archive-specimen-1958.jpg',
    url: 'https://images.unsplash.com/photo-1507842229451-7f01be7fe80d?auto=format&fit=crop&w=1200&q=80',
    size: '1.8 MB',
    dimensions: '2400 × 1600',
    mimeType: 'image/jpeg',
    bytes: 1887436,
    width: 2400,
    height: 1600,
  },
  {
    publicId: 'seed-logic-board-circuitry',
    name: 'logic-board-circuitry-macro.jpg',
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    size: '2.4 MB',
    dimensions: '2800 × 1860',
    mimeType: 'image/jpeg',
    bytes: 2516582,
    width: 2800,
    height: 1860,
  },
  {
    publicId: 'seed-cedar-forest-mist',
    name: 'cedar-forest-morning-mist.jpg',
    url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80',
    size: '3.1 MB',
    dimensions: '3200 × 2133',
    mimeType: 'image/jpeg',
    bytes: 3250585,
    width: 3200,
    height: 2133,
  },
  {
    publicId: 'seed-editorial-type-study',
    name: 'editorial-type-study-monochrome.jpg',
    url: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
    size: '1.4 MB',
    dimensions: '2000 × 1333',
    mimeType: 'image/jpeg',
    bytes: 1468006,
    width: 2000,
    height: 1333,
  },
];

export class MediaRepository {
  private readonly db: Database;
  private seeded = false;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private async ensureSeeded(): Promise<void> {
    if (this.seeded) return;
    const pool = this.db.getPool();
    const [countRows] = await pool.query<CountRow[]>(
      'SELECT COUNT(*) AS total FROM media_assets',
    );
    if ((countRows[0]?.total ?? 0) === 0) {
      for (const item of DEFAULT_MEDIA_SEED) {
        await pool.execute(
          `INSERT IGNORE INTO media_assets
           (public_id, name, url, size_label, dimensions_label, mime_type, bytes, width, height)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.publicId ?? `seed-${Date.now()}`,
            item.name,
            item.url,
            item.size ?? '1.5 MB',
            item.dimensions ?? '1200 × 800',
            item.mimeType ?? 'image/jpeg',
            item.bytes ?? 0,
            item.width ?? 1200,
            item.height ?? 800,
          ],
        );
      }
    }
    this.seeded = true;
  }

  private mapRow(row: MediaAssetRow): IMediaAssetProps {
    return {
      id: row.public_id,
      publicId: row.public_id,
      name: row.name,
      url: row.url,
      size: row.size_label,
      dimensions: row.dimensions_label,
      mimeType: row.mime_type,
      bytes: Number(row.bytes),
      width: Number(row.width),
      height: Number(row.height),
      createdAt: new Date(row.created_at),
    };
  }

  public async findAll(): Promise<IMediaAssetProps[]> {
    await this.ensureSeeded();
    const [rows] = await this.db
      .getPool()
      .execute<MediaAssetRow[]>(
        'SELECT * FROM media_assets ORDER BY created_at DESC, id DESC',
      );
    return rows.map((r) => this.mapRow(r));
  }

  public async create(dto: ICreateMediaAssetDto): Promise<IMediaAssetProps> {
    const publicId =
      dto.publicId?.trim() ||
      `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const sizeLabel =
      dto.size ||
      (dto.bytes ? `${(dto.bytes / 1024).toFixed(1)} KB` : '1.2 MB');
    const dimensionsLabel =
      dto.dimensions ||
      (dto.width && dto.height
        ? `${dto.width} × ${dto.height}`
        : '1600 × 1066');
    const mimeType = dto.mimeType || 'image/jpeg';

    await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO media_assets
       (public_id, name, url, size_label, dimensions_label, mime_type, bytes, width, height)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         url = VALUES(url),
         size_label = VALUES(size_label),
         dimensions_label = VALUES(dimensions_label),
         mime_type = VALUES(mime_type)`,
      [
        publicId,
        dto.name,
        dto.url,
        sizeLabel,
        dimensionsLabel,
        mimeType,
        dto.bytes ?? 0,
        dto.width ?? 0,
        dto.height ?? 0,
      ],
    );

    const [rows] = await this.db
      .getPool()
      .execute<MediaAssetRow[]>(
        'SELECT * FROM media_assets WHERE public_id = ? LIMIT 1',
        [publicId],
      );
    if (!rows[0]) {
      throw new Error('Failed to load created media asset');
    }
    return this.mapRow(rows[0]);
  }

  public async deleteByPublicId(publicId: string): Promise<boolean> {
    const [result] = await this.db
      .getPool()
      .execute<ResultSetHeader>(
        'DELETE FROM media_assets WHERE public_id = ? OR id = ?',
        [publicId, Number.isNaN(Number(publicId)) ? -1 : Number(publicId)],
      );
    return result.affectedRows > 0;
  }
}
