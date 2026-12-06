import { Request, Response } from 'express';
import { AnalyticsRange } from '../interfaces/analytics.interface.js';
import { AnalyticsService } from '../services/AnalyticsService.js';
import { AuditLogService } from '../services/AuditLogService.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { getRequestIp } from '../utils/requestIp.js';

export class AnalyticsController {
  private readonly analyticsService: AnalyticsService;
  private readonly auditLogService: AuditLogService;

  constructor(
    analyticsService: AnalyticsService,
    auditLogService: AuditLogService = new AuditLogService(),
  ) {
    this.analyticsService = analyticsService;
    this.auditLogService = auditLogService;
  }

  public recordPostView = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const slug = String(req.params.slug);
    const clientIp = getRequestIp(req);
    const userAgent =
      typeof req.headers['user-agent'] === 'string'
        ? req.headers['user-agent']
        : null;
    const bodyReferrer = (req.body as { referrer?: string } | undefined)
      ?.referrer;
    const headerReferrer =
      typeof req.headers.referer === 'string' ? req.headers.referer : null;

    const result = await this.analyticsService.recordPostView(
      slug,
      clientIp,
      userAgent,
      bodyReferrer ?? headerReferrer,
    );

    ApiResponse.success(res, result, 'Post view processed successfully');
  };

  public getDashboardAnalytics = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const range = (req.query.range as AnalyticsRange | undefined) ?? '7d';
    const data = await this.analyticsService.getDashboardAnalytics(range);
    ApiResponse.success(res, data, 'Analytics retrieved successfully');
  };

  public getAuditLogs = async (req: Request, res: Response): Promise<void> => {
    const page = Number(req.query.page) || 1;
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const action = req.query.action as string | undefined;
    const entityType = req.query.entityType as string | undefined;

    const result = await this.auditLogService.getLogs({
      page,
      limit,
      action,
      entityType,
    });

    ApiResponse.success(
      res,
      result.items,
      'Audit logs retrieved successfully',
      200,
      { pagination: result.pagination },
    );
  };
}
