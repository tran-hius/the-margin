import React, { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  CheckCircle,
  Eye,
  TrendingUp,
  ArrowUpRight,
  Plus,
  MessageSquare,
  Activity,
  Globe,
} from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAnalytics, useAuditLogs } from '../../hooks/useAnalytics';
import type { AnalyticsRange } from '../../types/blog';

export const DashboardOverviewPage: React.FC = () => {
  const { posts, categories } = useBlog();
  const { language, t, locale } = useLanguage();
  const isVi = language === 'vi';
  const [chartRange, setChartRange] = useState<AnalyticsRange>('7d');
  const [hoveredPoint, setHoveredPoint] = useState<{
    day: string;
    views: number;
    uniqueViews: number;
  } | null>(null);

  const { data: analytics, isLoading: isLoadingAnalytics } =
    useAnalytics(chartRange);
  const { activities, isLoading: isLoadingLogs } = useAuditLogs({
    page: 1,
    limit: 10,
  });

  const summary = analytics?.summary;
  const totalPosts = summary?.totalPosts ?? posts.length;
  const publishedPosts =
    summary?.publishedPosts ??
    posts.filter((p) => p.status === 'published').length;
  const draftPosts =
    summary?.draftPosts ?? posts.filter((p) => p.status === 'draft').length;
  const totalViews =
    summary?.totalViews ?? posts.reduce((sum, p) => sum + (p.views || 0), 0);
  const periodViews = summary?.periodViews ?? 0;
  const periodUniqueViews = summary?.periodUniqueViews ?? 0;
  const totalComments = summary?.totalComments ?? 0;
  const pendingComments = summary?.pendingComments ?? 0;

  // Recent posts
  const recentPosts = useMemo(() => {
    return [...posts]
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      )
      .slice(0, 5);
  }, [posts]);

  const topPosts = analytics?.topPosts ?? [];
  const topReferrers = analytics?.topReferrers ?? [];

  // Real daily view series from Backend Analytics API
  const chartData = useMemo(() => {
    const daily = analytics?.dailyViews ?? [];
    return daily.map((point) => {
      const d = new Date(`${point.date}T00:00:00Z`);
      const label = d.toLocaleDateString('en-US', {
        month: 'numeric',
        day: 'numeric',
        timeZone: 'UTC',
      });
      return {
        day: label,
        views: point.views,
        uniqueViews: point.uniqueViews,
      };
    });
  }, [analytics?.dailyViews]);

  const maxView = Math.max(...chartData.map((d) => d.views), 10);
  const minView = 0;
  const chartHeight = 220;
  const chartWidth = 720;
  const paddingX = 40;
  const paddingY = 30;

  const getCoordinates = useCallback(
    (index: number, val: number) => {
      const denom = Math.max(chartData.length - 1, 1);
      const x = paddingX + (index / denom) * (chartWidth - paddingX * 2);
      const normalizedY = (val - minView) / (maxView - minView || 1);
      const y =
        chartHeight - paddingY - normalizedY * (chartHeight - paddingY * 2);
      return { x, y };
    },
    [chartData.length, minView, maxView],
  );

  const pathD = useMemo(() => {
    return chartData.reduce((acc, curr, index) => {
      const { x, y } = getCoordinates(index, curr.views);
      return index === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [chartData, getCoordinates]);

  const areaD = useMemo(() => {
    if (chartData.length === 0) return '';
    const first = getCoordinates(0, chartData[0].views);
    const last = getCoordinates(
      chartData.length - 1,
      chartData[chartData.length - 1].views,
    );
    const bottomY = chartHeight - paddingY;
    return `${pathD} L ${last.x} ${bottomY} L ${first.x} ${bottomY} Z`;
  }, [pathD, chartData, getCoordinates]);

  const formatDate = (iso: string) => {
    if (!iso) return 'Draft';
    return new Date(iso).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
    });
  };

  const getCategoryName = (id: string) => {
    return categories.find((c) => c.id === id)?.name || 'General';
  };

  const labelStep = chartRange === '90d' ? 15 : chartRange === '30d' ? 5 : 1;

  return (
    <div className="space-y-8">
      {/* Title & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4DC] pb-5">
        <div>
          <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
            {t('dashboard.badge')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
            {t('dashboard.title')}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/admin/posts/create"
            className="px-4 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{t('dashboard.writeNew')}</span>
          </Link>
        </div>
      </div>

      {/* KPI Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5">
          <div className="flex items-center justify-between text-xs font-editorial-mono text-[#8E8F96] mb-2">
            <span>{t('dashboard.totalEssays')}</span>
            <FileText className="w-4 h-4 text-[#111215]" />
          </div>
          <div className="text-3xl font-bold font-editorial-serif text-[#111215]">
            {totalPosts}
          </div>
          <div className="mt-2 text-xs font-editorial-sans text-[#585960] flex items-center gap-1.5">
            <span className="font-medium text-[#111215]">
              {publishedPosts} {t('dashboard.live')}
            </span>
            <span>·</span>
            <span>
              {draftPosts} {t('dashboard.drafts')}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5">
          <div className="flex items-center justify-between text-xs font-editorial-mono text-[#8E8F96] mb-2">
            <span>{t('dashboard.totalImpressions')}</span>
            <Eye className="w-4 h-4 text-[#C93B2B]" />
          </div>
          <div className="text-3xl font-bold font-editorial-serif text-[#111215]">
            {totalViews.toLocaleString()}
          </div>
          <div className="mt-2 text-xs font-editorial-sans text-emerald-700 flex items-center gap-1 font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>
              {periodViews.toLocaleString()} ({periodUniqueViews.toLocaleString()}{' '}
              {isVi ? 'duy nhất' : 'unique'}) / {chartRange}
            </span>
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5">
          <div className="flex items-center justify-between text-xs font-editorial-mono text-[#8E8F96] mb-2">
            <span>{t('dashboard.publicArchive')}</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold font-editorial-serif text-[#111215]">
            {publishedPosts}
          </div>
          <div className="mt-2 text-xs font-editorial-sans text-[#585960]">
            {(totalPosts > 0 ? (publishedPosts / totalPosts) * 100 : 0).toFixed(
              0,
            )}
            % {t('dashboard.pubRatio')}
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5">
          <div className="flex items-center justify-between text-xs font-editorial-mono text-[#8E8F96] mb-2">
            <span>{t('dashboard.readerRemarks')}</span>
            <MessageSquare className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-3xl font-bold font-editorial-serif text-[#111215]">
            {totalComments}
          </div>
          <div className="mt-2 text-xs font-editorial-sans">
            {pendingComments > 0 ? (
              <Link
                to="/admin/comments"
                className="text-[#C93B2B] font-semibold hover:underline"
              >
                {pendingComments} {t('dashboard.awaitingApproval')}
              </Link>
            ) : (
              <span className="text-[#8E8F96]">
                {t('dashboard.allReviewed')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Real Analytics Chart */}
      <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-base font-bold font-editorial-sans text-[#111215] uppercase tracking-wider">
              {t('dashboard.trajectoryTitle')}
            </h2>
            <p className="text-xs text-[#585960] font-editorial-serif mt-0.5">
              {t('dashboard.trajectorySubtitle')}
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-[#F4F4EE] border border-[#E4E4DC] text-xs font-editorial-mono">
            {(['7d', '30d', '90d'] as const).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setChartRange(range)}
                className={`px-3 py-1 text-xs cursor-pointer transition-colors ${
                  chartRange === range
                    ? 'bg-[#111215] text-white font-bold'
                    : 'text-[#585960] hover:text-[#111215]'
                }`}
              >
                {range === '7d'
                  ? t('dashboard.days7')
                  : range === '30d'
                    ? t('dashboard.days30')
                    : isVi
                      ? '90 ngày'
                      : '90 Days'}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          {isLoadingAnalytics ? (
            <div className="h-56 flex items-center justify-center text-xs font-editorial-mono text-[#8E8F96]">
              {isVi
                ? 'Đang tải dữ liệu phân tích...'
                : 'Loading real analytics telemetry...'}
            </div>
          ) : chartData.length > 0 ? (
            <div className="min-w-[640px]">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-56"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                  const y = paddingY + ratio * (chartHeight - paddingY * 2);
                  const val = Math.round(maxView - ratio * (maxView - minView));
                  return (
                    <g key={i}>
                      <line
                        x1={paddingX}
                        y1={y}
                        x2={chartWidth - paddingX}
                        y2={y}
                        stroke="#EDEDE6"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={paddingX - 8}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="9"
                        fill="#8E8F96"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                <path d={areaD} fill="#FDF2F0" opacity="0.75" />

                <path
                  d={pathD}
                  fill="none"
                  stroke="#C93B2B"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {chartData.map((d, index) => {
                  const { x, y } = getCoordinates(index, d.views);
                  const isHovered = hoveredPoint?.day === d.day;
                  return (
                    <g key={index}>
                      <circle
                        cx={x}
                        cy={y}
                        r={isHovered ? 5 : chartRange === '90d' ? 2 : 3.5}
                        fill={isHovered ? '#C93B2B' : '#FFFFFF'}
                        stroke="#C93B2B"
                        strokeWidth="2"
                        className="cursor-pointer transition-all"
                        onMouseEnter={() => setHoveredPoint(d)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      />
                      {(index % labelStep === 0 ||
                        index === chartData.length - 1) && (
                        <text
                          x={x}
                          y={chartHeight - 8}
                          textAnchor="middle"
                          fontSize="9"
                          fill="#8E8F96"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {d.day}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center text-xs font-editorial-mono text-[#8E8F96]">
              {isVi
                ? 'Chưa có dữ liệu lượt xem trong khoảng thời gian này.'
                : 'No view telemetry recorded for this period yet.'}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between text-xs font-editorial-mono text-[#8E8F96] pt-2 border-t border-[#EDEDE6]">
          <span>
            {isVi
              ? 'Nguồn: Dữ liệu lượt xem thực (MySQL + Redis 24h dedup)'
              : 'Source: Live Analytics API (MySQL + Redis 24h dedup)'}
          </span>
          {hoveredPoint ? (
            <span className="text-[#C93B2B] font-bold">
              {hoveredPoint.day}: {hoveredPoint.views}{' '}
              {isVi ? 'lượt xem' : 'views'} ({hoveredPoint.uniqueViews}{' '}
              {isVi ? 'duy nhất' : 'unique'})
            </span>
          ) : (
            <span>
              {isVi
                ? 'Di chuột vào điểm trên biểu đồ để xem chi tiết từng ngày'
                : 'Hover a node for individual date counts'}
            </span>
          )}
        </div>
      </div>

      {/* Top Articles & Top Referrers */}
      {(topPosts.length > 0 || topReferrers.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4E4DC] p-5">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E4E4DC]">
              <h3 className="text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
                {isVi
                  ? `Bài Viết Nổi Bật (${chartRange})`
                  : `Top Dispatches (${chartRange})`}
              </h3>
              <span className="text-[10px] font-editorial-mono text-[#8E8F96]">
                {isVi ? 'Theo lượt xem thực' : 'By real views'}
              </span>
            </div>

            <div className="divide-y divide-[#EDEDE6]">
              {topPosts.slice(0, 5).map((tp) => (
                <div
                  key={tp.id}
                  className="py-2.5 flex items-center justify-between gap-4"
                >
                  <Link
                    to={`/admin/posts/${tp.id}/edit`}
                    className="text-sm font-bold font-editorial-serif text-[#111215] hover:text-[#C93B2B] truncate"
                  >
                    {tp.title}
                  </Link>
                  <div className="flex items-center gap-3 shrink-0 text-xs font-editorial-mono">
                    <span className="text-[#C93B2B] font-semibold">
                      +{tp.periodViews.toLocaleString()}
                    </span>
                    <span className="text-[#8E8F96]">
                      ({tp.viewsCount.toLocaleString()}{' '}
                      {isVi ? 'tổng' : 'total'})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E4E4DC] p-5">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E4E4DC]">
              <h3 className="text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#C93B2B]" />
                <span>
                  {isVi ? 'Nguồn Truy Cập' : 'Top Referrer Domains'}
                </span>
              </h3>
              <span className="text-[10px] font-editorial-mono text-[#8E8F96]">
                {chartRange}
              </span>
            </div>

            {topReferrers.length > 0 ? (
              <div className="divide-y divide-[#EDEDE6]">
                {topReferrers.slice(0, 5).map((ref) => (
                  <div
                    key={ref.domain}
                    className="py-2 flex items-center justify-between text-xs font-editorial-mono"
                  >
                    <span className="text-[#111215] truncate">{ref.domain}</span>
                    <span className="text-[#585960] font-semibold">
                      {ref.views.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs font-editorial-serif text-[#8E8F96] italic">
                {isVi
                  ? 'Chưa ghi nhận nguồn giới thiệu bên ngoài trong kỳ này.'
                  : 'No external referrer domains recorded in this window.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Two Column Section: Recent Articles & Real Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E4E4DC] p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E4E4DC]">
            <h3 className="text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
              {t('dashboard.recentArticles')}
            </h3>
            <Link
              to="/admin/posts"
              className="text-xs font-semibold uppercase tracking-wider text-[#C93B2B] hover:underline"
            >
              {t('dashboard.allArticles')}
            </Link>
          </div>

          <div className="divide-y divide-[#EDEDE6]">
            {recentPosts.map((post) => (
              <div
                key={post.id}
                className="py-3 flex items-center justify-between gap-4 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[10px] font-editorial-mono mb-1">
                    <span
                      className={`px-1.5 py-0.2 uppercase font-semibold ${
                        post.status === 'published'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : post.status === 'draft'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      {isVi
                        ? post.status === 'published'
                          ? 'Đã xuất bản'
                          : post.status === 'draft'
                            ? 'Bản nháp'
                            : 'Lưu trữ'
                        : post.status}
                    </span>
                    <span className="text-[#8E8F96]">
                      {getCategoryName(post.categoryId)}
                    </span>
                    <span className="text-[#8E8F96]">·</span>
                    <span className="text-[#8E8F96]">
                      {formatDate(post.updatedAt)}
                    </span>
                  </div>

                  <Link
                    to={`/admin/posts/${post.id}/edit`}
                    className="block text-sm font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors truncate"
                  >
                    {post.title}
                  </Link>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-editorial-mono text-[#8E8F96]">
                    {post.views.toLocaleString()} {t('article.views')}
                  </span>
                  <Link
                    to={`/admin/posts/${post.id}/edit`}
                    className="p-1.5 text-xs text-[#585960] hover:text-[#111215] hover:bg-[#F4F4EE] border border-[#E4E4DC]"
                  >
                    {t('dashboard.edit')}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E4E4DC] p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E4E4DC]">
            <h3 className="text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-[#C93B2B]" />
              <span>{t('dashboard.auditLog')}</span>
            </h3>
            <span className="text-[10px] font-editorial-mono text-[#8E8F96]">
              {t('dashboard.liveFeed')}
            </span>
          </div>

          <div className="space-y-4">
            {isLoadingLogs ? (
              <p className="text-xs font-editorial-mono text-[#8E8F96]">
                {isVi ? 'Đang tải nhật ký...' : 'Loading audit logs...'}
              </p>
            ) : activities.length > 0 ? (
              activities.slice(0, 8).map((act) => (
                <div key={act.id} className="text-xs flex items-start gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#C93B2B] mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-[#111215] font-editorial-sans">
                      {act.title}
                    </p>
                    <p className="text-[#585960] text-xs font-editorial-serif truncate">
                      {act.description}
                    </p>
                    <span className="text-[10px] font-editorial-mono text-[#8E8F96]">
                      {new Date(act.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      ·{' '}
                      {new Date(act.timestamp).toLocaleDateString([], {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  {act.link && (
                    <Link
                      to={act.link}
                      className="text-[#8E8F96] hover:text-[#111215] p-1"
                      title="View item"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs font-editorial-serif text-[#8E8F96] italic">
                {isVi
                  ? 'Chưa có hoạt động nào được ghi nhận.'
                  : 'No audit events recorded yet.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
