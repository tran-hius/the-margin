import mysql, { Pool, PoolConnection } from 'mysql2/promise';
import { appConfig } from '../config/app.config.js';
import { env } from '../config/env.js';
import { logger } from '../utils/Logger.js';

export class Database {
  private static instance: Database | null = null;
  private readonly pool: Pool;

  private constructor() {
    this.pool = mysql.createPool({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      database: env.db.name,
      waitForConnections: true,
      connectionLimit: appConfig.db.poolLimit,
      queueLimit: 0,
      timezone: 'Z',
    });
  }

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  public getPool(): Pool {
    return this.pool;
  }

  public async verifyConnection(): Promise<boolean> {
    let connection: PoolConnection | null = null;
    try {
      connection = await this.pool.getConnection();
      await connection.ping();
      logger.info('MySQL database connection verified successfully');
      return true;
    } catch (error) {
      logger.error({ err: error }, 'MySQL database connection check failed');
      return false;
    } finally {
      if (connection) {
        connection.release();
      }
    }
  }

  public async withTransaction<T>(
    callback: (connection: PoolConnection) => Promise<T>,
  ): Promise<T> {
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await callback(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  public async disconnect(): Promise<void> {
    await this.pool.end();
    logger.info('MySQL connection pool closed');
  }
}
