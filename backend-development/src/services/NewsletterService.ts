import crypto from 'node:crypto';
import { env } from '../config/env.js';
import {
  INewsletterCampaignProps,
  ISubscriberProps,
  ISubscriberQueryFilter,
  ISubscriberStatusCounts,
} from '../interfaces/newsletter.interface.js';
import { NewsletterRepository } from '../repositories/NewsletterRepository.js';
import { IPostRepository } from '../repositories/interfaces/IPostRepository.js';
import { PostRepository } from '../repositories/PostRepository.js';
import { PaginatedResult } from '../types/api.types.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/Logger.js';
import { MailerService } from './MailerService.js';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeCsvField(val: string | number | null | undefined): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export class NewsletterService {
  private readonly repo: NewsletterRepository;
  private readonly postRepo: IPostRepository;
  private readonly mailer: MailerService;

  constructor(
    repo: NewsletterRepository = new NewsletterRepository(),
    postRepo: IPostRepository = new PostRepository(),
    mailer: MailerService = new MailerService(),
  ) {
    this.repo = repo;
    this.postRepo = postRepo;
    this.mailer = mailer;
  }

  public async subscribe(
    rawEmail: string,
    locale = 'vi',
  ): Promise<{ status: 'PENDING' | 'ALREADY_ACTIVE'; message: string }> {
    const email = rawEmail.trim().toLowerCase();
    const existing = await this.repo.findByEmail(email);

    if (existing && existing.status === 'ACTIVE') {
      return {
        status: 'ALREADY_ACTIVE',
        message: 'This email address is already subscribed.',
      };
    }

    const confirmToken = crypto.randomBytes(24).toString('hex');
    const unsubscribeToken =
      existing?.unsubscribeToken || crypto.randomBytes(24).toString('hex');

    await this.repo.upsertPendingSubscriber({
      email,
      confirmToken,
      unsubscribeToken,
      locale: locale.startsWith('en') ? 'en' : 'vi',
    });

    const confirmUrl = `${env.mail.publicAppUrl.replace(/\/$/, '')}/newsletter/confirm/${confirmToken}`;
    const isVi = !locale.startsWith('en');

    const subject = isVi
      ? 'Xác nhận đăng ký bản tin The Margin'
      : 'Confirm your subscription to The Margin';

    const html = `
      <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; color: #111215; padding: 24px;">
        <p style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #C93B2B; font-family: monospace;">THE MARGIN · DISPATCH</p>
        <h1 style="font-size: 24px; margin: 8px 0 16px;">${escapeHtml(subject)}</h1>
        <p style="font-size: 16px; line-height: 1.7; color: #585960;">
          ${
            isVi
              ? 'Cảm ơn bạn đã đăng ký nhận bài viết mới từ The Margin. Vui lòng nhấn vào nút bên dưới để xác nhận địa chỉ email của bạn.'
              : 'Thank you for subscribing to The Margin. Please click the button below to confirm your email address.'
          }
        </p>
        <p style="margin: 28px 0;">
          <a href="${escapeHtml(confirmUrl)}" style="display: inline-block; background: #111215; color: #FBFBF9; padding: 12px 24px; text-decoration: none; font-family: sans-serif; font-size: 12px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase;">
            ${isVi ? 'Xác Nhận Đăng Ký' : 'Confirm Subscription'}
          </a>
        </p>
        <p style="font-size: 12px; color: #8E8F96; font-family: monospace;">
          ${isVi ? 'Nếu bạn không yêu cầu đăng ký này, hãy bỏ qua email này.' : 'If you did not request this subscription, you can safely ignore this email.'}
        </p>
      </div>
    `;

    // Dispatch asynchronously so the HTTP response stays snappy
    setImmediate(() => {
      void this.mailer.sendMail({ to: email, subject, html }).catch((err) => {
        logger.error(
          { err, email },
          'Failed to send double opt-in confirmation email',
        );
      });
    });

    return {
      status: 'PENDING',
      message: isVi
        ? 'Vui lòng kiểm tra hộp thư để xác nhận đăng ký.'
        : 'Please check your inbox to confirm your subscription.',
    };
  }

  public async confirm(token: string): Promise<{ email: string }> {
    const subscriber = await this.repo.findByConfirmToken(token);
    if (!subscriber) {
      throw AppError.notFound('Confirmation token is invalid or expired');
    }
    await this.repo.confirmById(subscriber.id);
    return { email: subscriber.email };
  }

  public async unsubscribe(token: string): Promise<{ email: string }> {
    const subscriber = await this.repo.findByUnsubscribeToken(token);
    if (!subscriber) {
      throw AppError.notFound('Unsubscribe link is invalid');
    }
    await this.repo.unsubscribeById(subscriber.id);
    return { email: subscriber.email };
  }

  public async listSubscribers(filter: ISubscriberQueryFilter): Promise<{
    result: PaginatedResult<ISubscriberProps>;
    counts: ISubscriberStatusCounts;
  }> {
    const [result, counts] = await Promise.all([
      this.repo.listSubscribers(filter),
      this.repo.countByStatus(),
    ]);
    return { result, counts };
  }

  public async deleteSubscriber(id: number): Promise<void> {
    const deleted = await this.repo.deleteById(id);
    if (!deleted) {
      throw AppError.notFound('Subscriber not found');
    }
  }

  public async exportSubscribersCsv(): Promise<string> {
    const rows = await this.repo.findAllForExport();
    const header = [
      'id',
      'email',
      'status',
      'locale',
      'confirmed_at',
      'unsubscribed_at',
      'created_at',
    ].join(',');
    const lines = rows.map((r) =>
      [
        escapeCsvField(r.id),
        escapeCsvField(r.email),
        escapeCsvField(r.status),
        escapeCsvField(r.locale),
        escapeCsvField(r.confirmedAt?.toISOString() ?? ''),
        escapeCsvField(r.unsubscribedAt?.toISOString() ?? ''),
        escapeCsvField(r.createdAt.toISOString()),
      ].join(','),
    );
    return [header, ...lines].join('\n');
  }

  public async listCampaigns(limit = 20): Promise<INewsletterCampaignProps[]> {
    return this.repo.listCampaigns(limit);
  }

  public async queuePostCampaign(input: {
    postId: number;
    subject?: string;
    previewText?: string;
  }): Promise<INewsletterCampaignProps> {
    const post = await this.postRepo.findById(input.postId);
    if (!post) {
      throw AppError.notFound('Post not found');
    }

    const recipients = await this.repo.findAllActive();
    const subject = input.subject?.trim() || `New Dispatch: ${post.title}`;
    const previewText =
      input.previewText?.trim() || post.excerpt || post.title;
    const postUrl = `${env.mail.publicAppUrl.replace(/\/$/, '')}/blog/${post.slug}`;

    const baseHtml = `
      <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; color: #111215; padding: 24px;">
        <p style="font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #C93B2B; font-family: monospace;">THE MARGIN · NEW ESSAY</p>
        <h1 style="font-size: 28px; line-height: 1.25; margin: 8px 0 12px;">${escapeHtml(post.title)}</h1>
        <p style="font-size: 16px; line-height: 1.7; color: #585960;">${escapeHtml(previewText)}</p>
        <p style="margin: 28px 0;">
          <a href="${escapeHtml(postUrl)}" style="display: inline-block; background: #111215; color: #FBFBF9; padding: 12px 24px; text-decoration: none; font-family: sans-serif; font-size: 12px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase;">Read the full essay →</a>
        </p>
        <hr style="border: 0; border-top: 1px solid #E4E4DC; margin: 28px 0;" />
        <p style="font-size: 11px; color: #8E8F96; font-family: monospace;">
          You received this because you subscribed to The Margin.
          <a href="{{UNSUBSCRIBE_URL}}" style="color: #C93B2B;">Unsubscribe</a>
        </p>
      </div>
    `;

    const campaign = await this.repo.createCampaign({
      postId: post.id,
      subject,
      previewText,
      htmlBody: baseHtml,
      totalRecipients: recipients.length,
    });

    // Non-blocking async dispatch worker
    setImmediate(() => {
      void this.dispatchCampaign(campaign.id, subject, baseHtml, recipients);
    });

    return campaign;
  }

  private async dispatchCampaign(
    campaignId: number,
    subject: string,
    templateHtml: string,
    recipients: Array<{ email: string; unsubscribeToken: string }>,
  ): Promise<void> {
    try {
      await this.repo.updateCampaignStatus(campaignId, { status: 'SENDING' });
      let sentCount = 0;
      let failedCount = 0;
      const appBase = env.mail.publicAppUrl.replace(/\/$/, '');

      for (const subscriber of recipients) {
        const unsubUrl = `${appBase}/newsletter/unsubscribe/${subscriber.unsubscribeToken}`;
        const html = templateHtml.replace(
          '{{UNSUBSCRIBE_URL}}',
          escapeHtml(unsubUrl),
        );
        try {
          await this.mailer.sendMail({
            to: subscriber.email,
            subject,
            html,
          });
          sentCount += 1;
        } catch (err) {
          failedCount += 1;
          logger.warn(
            { err, campaignId, email: subscriber.email },
            'Failed sending newsletter to subscriber',
          );
        }
      }

      await this.repo.updateCampaignStatus(campaignId, {
        status: failedCount > 0 && sentCount === 0 ? 'FAILED' : 'SENT',
        sentCount,
        failedCount,
        markSentAt: true,
      });
    } catch (err) {
      logger.error({ err, campaignId }, 'Newsletter campaign dispatch failed');
      await this.repo
        .updateCampaignStatus(campaignId, { status: 'FAILED' })
        .catch(() => undefined);
    }
  }
}
