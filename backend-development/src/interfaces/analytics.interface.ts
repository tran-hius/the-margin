export type AnalyticsRange = '7d' | '30d' | '90d';

export interface IDailyViewPoint {
  date: string; // YYYY-MM-DD
  views: number;
  uniqueViews: number;
}

export interface ITopPostAnalytics {
  id: number;
  title: string;
  slug: string;
  status: 'DRAFT' | 'PUBLISHED';
  viewsCount: number;
  periodViews: number;
  publishedAt: Date | null;
}

export interface IReferrerAnalytics {
  domain: string;
  views: number;
}

export interface IAnalyticsSummary {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalViews: number;
  periodViews: number;
  periodUniqueViews: number;
  totalComments: number;
  pendingComments: number;
  approvedComments: number;
}

export interface IAnalyticsDashboardResponse {
  range: AnalyticsRange;
  summary: IAnalyticsSummary;
  dailyViews: IDailyViewPoint[];
  topPosts: ITopPostAnalytics[];
  topReferrers: IReferrerAnalytics[];
}

export interface IRecordViewResult {
  postId: number;
  slug: string;
  viewsCount: number;
  counted: boolean;
}
