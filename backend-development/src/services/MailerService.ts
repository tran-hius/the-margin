import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../utils/Logger.js';

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export class MailerService {
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter | null {
    if (!env.mail.smtpHost) return null;
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.mail.smtpHost,
        port: env.mail.smtpPort,
        secure: env.mail.smtpPort === 465,
        auth:
          env.mail.smtpUser && env.mail.smtpPass
            ? { user: env.mail.smtpUser, pass: env.mail.smtpPass }
            : undefined,
      });
    }
    return this.transporter;
  }

  public async sendMail(options: SendMailOptions): Promise<void> {
    if (env.mail.resendApiKey) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.mail.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: env.mail.from,
          to: [options.to],
          subject: options.subject,
          html: options.html,
          text: options.text,
        }),
      });
      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Resend API error (${response.status}): ${body}`);
      }
      return;
    }

    const transporter = this.getTransporter();
    if (transporter) {
      await transporter.sendMail({
        from: env.mail.from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });
      return;
    }

    logger.info(
      { to: options.to, subject: options.subject },
      'MailerService (no SMTP/Resend configured): logged outbound email',
    );
  }
}
