import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { Database } from '../database/Database.js';
import { SiteSettings } from '../entities/SiteSettings.js';
import {
  DEFAULT_SITE_SETTINGS,
  ISiteSettingsData,
} from '../interfaces/settings.interface.js';
import { ISettingsRepository } from './interfaces/ISettingsRepository.js';

interface SiteSettingsRow extends RowDataPacket {
  id: number;
  settings_json: string | ISiteSettingsData;
  created_at: Date;
  updated_at: Date;
}

export class SettingsRepository implements ISettingsRepository {
  private readonly db: Database;
  private tableInitialized = false;

  constructor(db: Database = Database.getInstance()) {
    this.db = db;
  }

  private async ensureTable(): Promise<void> {
    if (this.tableInitialized) {
      return;
    }
    await this.db.getPool().execute(`
      CREATE TABLE IF NOT EXISTS site_settings (
        id INT UNSIGNED NOT NULL DEFAULT 1,
        settings_json JSON NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    this.tableInitialized = true;
  }

  private mapRow(row: SiteSettingsRow): SiteSettings {
    const parsed: Partial<ISiteSettingsData> =
      typeof row.settings_json === 'string'
        ? (JSON.parse(row.settings_json) as Partial<ISiteSettingsData>)
        : row.settings_json;

    return new SiteSettings({
      blogName: parsed.blogName ?? DEFAULT_SITE_SETTINGS.blogName,
      blogTagline: parsed.blogTagline ?? DEFAULT_SITE_SETTINGS.blogTagline,
      description: parsed.description ?? DEFAULT_SITE_SETTINGS.description,
      authorName: parsed.authorName ?? DEFAULT_SITE_SETTINGS.authorName,
      authorRole: parsed.authorRole ?? DEFAULT_SITE_SETTINGS.authorRole,
      authorBio: parsed.authorBio ?? DEFAULT_SITE_SETTINGS.authorBio,
      authorAvatar: parsed.authorAvatar ?? DEFAULT_SITE_SETTINGS.authorAvatar,
      authorLocation:
        parsed.authorLocation ?? DEFAULT_SITE_SETTINGS.authorLocation,
      newsletterHeadline:
        parsed.newsletterHeadline ?? DEFAULT_SITE_SETTINGS.newsletterHeadline,
      newsletterDescription:
        parsed.newsletterDescription ??
        DEFAULT_SITE_SETTINGS.newsletterDescription,
      socialLinks: {
        ...DEFAULT_SITE_SETTINGS.socialLinks,
        ...(parsed.socialLinks ?? {}),
      },
      seo: {
        ...DEFAULT_SITE_SETTINGS.seo,
        ...(parsed.seo ?? {}),
      },
      about: {
        ...DEFAULT_SITE_SETTINGS.about,
        ...(parsed.about ?? {}),
        convictions:
          parsed.about?.convictions ?? DEFAULT_SITE_SETTINGS.about.convictions,
        skills: parsed.about?.skills ?? DEFAULT_SITE_SETTINGS.about.skills,
        readingList:
          parsed.about?.readingList ?? DEFAULT_SITE_SETTINGS.about.readingList,
      },
      updatedAt: new Date(row.updated_at),
    });
  }

  public async getSettings(): Promise<SiteSettings | null> {
    await this.ensureTable();
    const [rows] = await this.db
      .getPool()
      .execute<SiteSettingsRow[]>(
        'SELECT id, settings_json, created_at, updated_at FROM site_settings WHERE id = 1 LIMIT 1',
      );
    return rows[0] ? this.mapRow(rows[0]) : null;
  }

  public async upsertSettings(data: ISiteSettingsData): Promise<SiteSettings> {
    await this.ensureTable();
    const payload = JSON.stringify(data);
    await this.db.getPool().execute<ResultSetHeader>(
      `INSERT INTO site_settings (id, settings_json)
       VALUES (1, ?)
       ON DUPLICATE KEY UPDATE settings_json = VALUES(settings_json)`,
      [payload],
    );

    const saved = await this.getSettings();
    if (!saved) {
      throw new Error('Failed to retrieve saved site settings');
    }
    return saved;
  }
}
