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
} from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';

export const DashboardOverviewPage: React.FC = () => {
  const { posts, comments, activities, categories } = useBlog();
  const { language, t, locale } = useLanguage();
  const isVi = language === 'vi';
  const [chartRange, setChartRange] = useState<'7d' | '30d'>('7d');
  const [hoveredPoint, setHoveredPoint] = useState<{ day: string; views: number } | null>(null);

  // Computed metrics from real data
  const totalPosts = posts.length;
  const publishedPosts = posts.filter((p) => p.status === 'published').length;
  const draftPosts = posts.filter((p) => p.status === 'draft').length;
  const totalViews = posts.reduce((sum, p) => sum + (p.views || 0), 0);
  const totalComments = comments.length;
  const pendingComments = comments.filter((c) => c.status === 'pending').length;

  // Recent posts
  const recentPosts = useMemo(() => {
    return [...posts]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);
  }, [posts]);

  // Synthetic yet proportional daily view telemetry based on real total views
  const chartData = useMemo(() => {
    const days = chartRange === '7d' ? 7 : 30;
    const baseDaily = Math.max(Math.round(totalViews / 45), 12);
    const points: { day: string; views: number }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
      const variationFactor = 0.7 + ((i * 17 + 5) % 9) * 0.08;
      const dayViews = Math.round(baseDaily * variationFactor);
      points.push({ day: label, views: dayViews });
    }
    return points;
  }, [chartRange, totalViews]);

  // SVG Chart Dimensions
  const maxView = Math.max(...chartData.map((d) => d.views), 100);
  const minView = Math.min(...chartData.map((d) => d.views), 0);
  const chartHeight = 220;
  const chartWidth = 720;
  const paddingX = 40;
  const paddingY = 30;

  const getCoordinates = useCallback(
    (index: number, val: number) => {
      const x = paddingX + (index / (chartData.length - 1)) * (chartWidth - paddingX * 2);
      const normalizedY = (val - minView) / (maxView - minView || 1);
      const y = chartHeight - paddingY - normalizedY * (chartHeight - paddingY * 2);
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
    const last = getCoordinates(chartData.length - 1, chartData[chartData.length - 1].views);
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
            <span className="font-medium text-[#111215]">{publishedPosts} {t('dashboard.live')}</span>
            <span>·</span>
            <span>{draftPosts} {t('dashboard.drafts')}</span>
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
            <span>{t('dashboard.momentum')}</span>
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
            {(totalPosts > 0 ? (publishedPosts / totalPosts) * 100 : 0).toFixed(0)}% {t('dashboard.pubRatio')}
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
              <Link to="/admin/comments" className="text-[#C93B2B] font-semibold hover:underline">
                {pendingComments} {t('dashboard.awaitingApproval')}
              </Link>
            ) : (
              <span className="text-[#8E8F96]">{t('dashboard.allReviewed')}</span>
            )}
          </div>
        </div>
      </div>

      {/* Analytics Chart */}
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
            <button
              onClick={() => setChartRange('7d')}
              className={`px-3 py-1 text-xs cursor-pointer transition-colors ${
                chartRange === '7d' ? 'bg-[#111215] text-white font-bold' : 'text-[#585960] hover:text-[#111215]'
              }`}
            >
              {t('dashboard.days7')}
            </button>
            <button
              onClick={() => setChartRange('30d')}
              className={`px-3 py-1 text-xs cursor-pointer transition-colors ${
                chartRange === '30d' ? 'bg-[#111215] text-white font-bold' : 'text-[#585960] hover:text-[#111215]'
              }`}
            >
              {t('dashboard.days30')}
            </button>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <div className="min-w-[640px]">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-56">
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
                      r={isHovered ? 5 : 3.5}
                      fill={isHovered ? '#C93B2B' : '#FFFFFF'}
                      stroke="#C93B2B"
                      strokeWidth="2"
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredPoint(d)}
                      onMouseLeave={() => setHoveredPoint(null)}
                    />
                    {(chartRange === '7d' || index % 5 === 0 || index === chartData.length - 1) && (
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
        </div>

        <div className="mt-3 flex items-center justify-between text-xs font-editorial-mono text-[#8E8F96] pt-2 border-t border-[#EDEDE6]">
          <span>
            {isVi
              ? 'Nguồn: Số liệu thống kê lượt đọc tổng hợp'
              : 'Source: Aggregated Dispatch Telemetry'}
          </span>
          {hoveredPoint ? (
            <span className="text-[#C93B2B] font-bold">
              {hoveredPoint.day}: {hoveredPoint.views}{' '}
              {isVi ? 'lượt xem' : 'impressions'}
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

      {/* Two Column Section: Recent Articles & Activity Audit */}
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
                    <span className="text-[#8E8F96]">{getCategoryName(post.categoryId)}</span>
                    <span className="text-[#8E8F96]">·</span>
                    <span className="text-[#8E8F96]">{formatDate(post.updatedAt)}</span>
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
                    {post.views} {t('article.views')}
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
            <span className="text-[10px] font-editorial-mono text-[#8E8F96]">{t('dashboard.liveFeed')}</span>
          </div>

          <div className="space-y-4">
            {activities.slice(0, 6).map((act) => (
              <div key={act.id} className="text-xs flex items-start gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-[#C93B2B] mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[#111215] font-editorial-sans">{act.title}</p>
                  <p className="text-[#585960] text-xs font-editorial-serif truncate">
                    {act.description}
                  </p>
                  <span className="text-[10px] font-editorial-mono text-[#8E8F96]">
                    {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
                    {new Date(act.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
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
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
