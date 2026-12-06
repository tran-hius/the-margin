import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLanguage } from '../context/LanguageContext';
import { queryKeys } from '../lib/queryClient';
import { apiClient } from '../services/apiClient';
import type {
  ActivityItem,
  AnalyticsDashboardData,
  AnalyticsRange,
  AuditLogEntry,
} from '../types/blog';
import { mapAuditLogToActivity } from '../utils/blogMappers';

export function useAnalytics(
  range: AnalyticsRange = '7d',
  enabled = true,
) {
  return useQuery<AnalyticsDashboardData>({
    queryKey: queryKeys.analytics.dashboard(range),
    queryFn: () => apiClient.getAnalytics(range),
    enabled,
    staleTime: 30 * 1000,
  });
}

export function useAuditLogs(
  params?: {
    page?: number;
    limit?: number;
    action?: string;
    entityType?: string;
  },
  enabled = true,
) {
  const { language } = useLanguage();

  const query = useQuery<{
    items: AuditLogEntry[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>({
    queryKey: queryKeys.analytics.auditLogs(params),
    queryFn: () => apiClient.getAuditLogs(params),
    enabled,
    staleTime: 30 * 1000,
  });

  const activities: ActivityItem[] = useMemo(
    () => (query.data?.items ?? []).map((log) => mapAuditLogToActivity(log, language)),
    [query.data?.items, language],
  );

  return {
    ...query,
    logs: query.data?.items ?? [],
    pagination: query.data?.pagination,
    activities,
  };
}
