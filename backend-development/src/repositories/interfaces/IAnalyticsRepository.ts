import {
  IDailyViewPoint,
  IReferrerAnalytics,
  ITopPostAnalytics,
} from '../../interfaces/analytics.interface.js';

export interface IAnalyticsCountsSnapshot {
  totalPosts: number;
  publishedPosts: number;
  draftPosts: number;
  totalViews: number;
  totalComments: number;
  pendingComments: number;
  approvedComments: number;
}

export interface IAnalyticsRepository {
  recordDailyView(
    postId: number,
    viewDate: string,
    isUnique: boolean,
    referrerDomain?: string | null,
  ): Promise<void>;
  getDailyViews(startDate: string, endDate: string): Promise<IDailyViewPoint[]>;
  getTopPosts(startDate: string, limit?: number): Promise<ITopPostAnalytics[]>;
  getTopReferrers(
    startDate: string,
    limit?: number,
  ): Promise<IReferrerAnalytics[]>;
  getCountsSnapshot(): Promise<IAnalyticsCountsSnapshot>;
}
