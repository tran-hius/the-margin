import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RowDataPacket } from 'mysql2/promise';
import { Database } from './Database.js';
import { logger } from '../utils/Logger.js';

interface MigrationRow extends RowDataPacket {
  filename: string;
}

export async function runMigrations(): Promise<void> {
  const db = Database.getInstance();
  const pool = db.getPool();

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      filename VARCHAR(255) NOT NULL,
      executed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      CONSTRAINT uq_schema_migrations_filename UNIQUE (filename)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  const [executedRows] = await pool.query<MigrationRow[]>(
    'SELECT filename FROM schema_migrations ORDER BY id ASC',
  );
  const executedSet = new Set(executedRows.map((r) => r.filename));

  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const migrationsDir = path.join(currentDir, 'migrations');

  const files = (await fs.readdir(migrationsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const filename of files) {
    if (executedSet.has(filename)) {
      logger.info({ filename }, 'Skipping already executed migration');
      continue;
    }

    const filePath = path.join(migrationsDir, filename);
    const sqlContent = await fs.readFile(filePath, 'utf-8');

    const statements = sqlContent
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    logger.info({ filename }, 'Applying migration...');

    await db.withTransaction(async (connection) => {
      for (const statement of statements) {
        await connection.query(statement);
      }
      await connection.execute(
        'INSERT INTO schema_migrations (filename) VALUES (?)',
        [filename],
      );
    });

    logger.info({ filename }, 'Migration applied successfully');
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) ===
    path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runMigrations()
    .then(async () => {
      logger.info('All migrations completed');
      await Database.getInstance().disconnect();
      process.exit(0);
    })
    .catch(async (error: unknown) => {
      logger.error({ err: error }, 'Migration execution failed');
      await Database.getInstance().disconnect();
      process.exit(1);
    });
}
