export type SubscriberStatus = 'PENDING' | 'ACTIVE' | 'UNSUBSCRIBED';
export type CampaignStatus = 'QUEUED' | 'SENDING' | 'SENT' | 'FAILED';

export interface ISubscriberProps {
  id: number;
  email: string;
  status: SubscriberStatus;
  locale: string;
  confirmedAt: Date | null;
  unsubscribedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISubscriberInternalProps extends ISubscriberProps {
  confirmToken: string | null;
  unsubscribeToken: string;
}

export interface ISubscriberQueryFilter {
  page: number;
  limit: number;
  status?: SubscriberStatus;
  search?: string;
}

export interface ISubscriberStatusCounts {
  total: number;
  active: number;
  pending: number;
  unsubscribed: number;
}

export interface INewsletterCampaignProps {
  id: number;
  postId: number | null;
  subject: string;
  previewText: string | null;
  status: CampaignStatus;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  sentAt: Date | null;
  createdAt: Date;
}
