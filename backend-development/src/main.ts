import { App } from './app.js';
import { env } from './config/env.js';
import { Database } from './database/Database.js';
import { runMigrations } from './database/migrate.js';
import { seedAdmin } from './database/seed.js';
import { RedisClient } from './redis/RedisClient.js';
import { SchedulerService } from './services/SchedulerService.js';
import { logger } from './utils/Logger.js';

async function bootstrap(): Promise<void> {
  const db = Database.getInstance();
  const redis = RedisClient.getInstance();

  const dbConnected = await db.verifyConnection();
  if (!dbConnected) {
    logger.fatal('Could not connect to MySQL database. Exiting...');
    process.exit(1);
  }

  const redisConnected = await redis.verifyConnection();
  if (!redisConnected) {
    logger.fatal('Could not connect to Redis. Exiting...');
    process.exit(1);
  }

  // Ensure migrations and initial Admin seed are applied on startup
  await runMigrations();
  await seedAdmin();

  const application = new App();
  const scheduler = new SchedulerService();
  scheduler.start();

  const server = application.app.listen(env.port, () => {
    logger.info(
      { port: env.port, env: env.nodeEnv },
      `Personal Blog Backend API listening on http://localhost:${env.port}`,
    );
  });

  const gracefulShutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Received shutdown signal. Closing resources...');
    scheduler.stop();
    server.close(async () => {
      try {
        await Promise.all([db.disconnect(), redis.disconnect()]);
        logger.info('Graceful shutdown completed.');
        process.exit(0);
      } catch (error) {
        logger.error({ err: error }, 'Error during graceful shutdown');
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => void gracefulShutdown('SIGINT'));
}

bootstrap().catch((error: unknown) => {
  logger.fatal({ err: error }, 'Failed to bootstrap application');
  process.exit(1);
});
