import { Request, Response } from 'express';
import { SubscriberStatus } from '../interfaces/newsletter.interface.js';
import { NewsletterService } from '../services/NewsletterService.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class NewsletterController {
  private readonly service: NewsletterService;

  constructor(service: NewsletterService = new NewsletterService()) {
    this.service = service;
  }

  public subscribe = async (req: Request, res: Response): Promise<void> => {
    const { email, locale } = req.body as { email: string; locale?: string };
    const headerLang =
      typeof req.headers['accept-language'] === 'string'
        ? req.headers['accept-language']
        : 'vi';
    const result = await this.service.subscribe(email, locale || headerLang);
    ApiResponse.success(res, result, result.message, 200);
  };

  public confirm = async (req: Request, res: Response): Promise<void> => {
    const token = String(req.params.token);
    const data = await this.service.confirm(token);
    ApiResponse.success(res, data, 'Subscription confirmed successfully');
  };

  public unsubscribe = async (req: Request, res: Response): Promise<void> => {
    const token = String(req.params.token);
    const data = await this.service.unsubscribe(token);
    ApiResponse.success(res, data, 'You have been unsubscribed');
  };

  public listSubscribers = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(Math.max(1, Number(req.query.limit) || 20), 100);
    const status = req.query.status as SubscriberStatus | undefined;
    const search =
      typeof req.query.search === 'string'
        ? req.query.search.trim()
        : undefined;

    const { result, counts } = await this.service.listSubscribers({
      page,
      limit,
      status,
      search,
    });

    ApiResponse.success(
      res,
      { items: result.items, counts },
      'Subscribers retrieved successfully',
      200,
      { pagination: result.pagination },
    );
  };

  public exportSubscribers = async (
    _req: Request,
    res: Response,
  ): Promise<void> => {
    const csv = await this.service.exportSubscribersCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="the-margin-subscribers.csv"',
    );
    res.status(200).send(csv);
  };

  public deleteSubscriber = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const id = Number(req.params.id);
    await this.service.deleteSubscriber(id);
    ApiResponse.success(res, null, 'Subscriber removed');
  };

  public listCampaigns = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const limit = Number(req.query.limit) || 20;
    const campaigns = await this.service.listCampaigns(limit);
    ApiResponse.success(res, campaigns, 'Campaigns retrieved successfully');
  };

  public sendPostCampaign = async (
    req: Request,
    res: Response,
  ): Promise<void> => {
    const { postId, subject, previewText } = req.body as {
      postId: number;
      subject?: string;
      previewText?: string;
    };
    const campaign = await this.service.queuePostCampaign({
      postId,
      subject,
      previewText,
    });
    ApiResponse.success(
      res,
      campaign,
      'Newsletter campaign queued for asynchronous delivery',
      202,
    );
  };
}
