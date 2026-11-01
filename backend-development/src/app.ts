import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Application, NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { appConfig } from './config/app.config.js';
import { env } from './config/env.js';
import { Database } from './database/Database.js';
import { errorMiddleware } from './middlewares/error.middleware.js';
import { localizationMiddleware } from './middlewares/localization.middleware.js';
import { notFoundMiddleware } from './middlewares/not-found.middleware.js';
import { generalRateLimiter } from './middlewares/rate-limit.middleware.js';
import { RedisClient } from './redis/RedisClient.js';
import { createSyndicationRouter } from './routers/syndication.routes.js';
import { createApiRouter } from './routes/index.js';
import { ApiResponse } from './utils/ApiResponse.js';
import { logger } from './utils/Logger.js';

export class App {
  public readonly app: Application;

  constructor() {
    this.app = express();
    this.configureMiddlewares();
    this.configureRoutes();
    this.configureErrorHandling();
  }

  private configureMiddlewares(): void {
    this.app.set('trust proxy', 1);
    this.app.use(helmet());
    this.app.use(
      cors({
        origin: env.corsOrigin.split(',').map((o) => o.trim()),
        credentials: true,
      }),
    );
    this.app.use(express.json({ limit: '1mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '1mb' }));
    this.app.use(cookieParser());
    this.app.use(localizationMiddleware);

    // HTTP Access Logger Middleware (Requirement 10.6)
    this.app.use((req: Request, res: Response, next: NextFunction) => {
      const startTime = Date.now();
      res.on('finish', () => {
        const durationMs = Date.now() - startTime;
        logger.info(
          {
            method: req.method,
            path: req.originalUrl,
            statusCode: res.statusCode,
            durationMs,
          },
          'HTTP request completed',
        );
      });
      next();
    });

    this.app.use(generalRateLimiter);
  }

  private configureRoutes(): void {
    this.app.get('/health', async (_req: Request, res: Response) => {
      const [dbHealthy, redisHealthy] = await Promise.all([
        Database.getInstance().verifyConnection(),
        RedisClient.getInstance().verifyConnection(),
      ]);

      const isHealthy = dbHealthy && redisHealthy;
      const statusCode = isHealthy ? 200 : 503;

      ApiResponse.success(
        res,
        {
          status: isHealthy ? 'healthy' : 'degraded',
          services: {
            mysql: dbHealthy ? 'connected' : 'disconnected',
            redis: redisHealthy ? 'connected' : 'disconnected',
          },
          timestamp: new Date().toISOString(),
        },
        isHealthy ? 'System is healthy' : 'System is degraded',
        statusCode,
      );
    });

    this.app.use('/', createSyndicationRouter());
    this.app.use(appConfig.apiPrefix, createApiRouter());
  }

  private configureErrorHandling(): void {
    this.app.use(notFoundMiddleware);
    this.app.use(errorMiddleware);
  }
}
