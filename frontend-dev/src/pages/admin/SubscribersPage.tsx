import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Mail,
  Download,
  Trash2,
  Send,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  studioApi,
  type NewsletterCampaign,
  type SubscriberCounts,
  type SubscriberItem,
  type SubscriberStatus,
} from '../../services/studioApi';

export const SubscribersPage: React.FC = () => {
  const { posts } = useBlog();
  const { showToast } = useToast();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';

  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([]);
  const [counts, setCounts] = useState<SubscriberCounts>({
    total: 0,
    active: 0,
    pending: 0,
    unsubscribed: 0,
  });
  const [campaigns, setCampaigns] = useState<NewsletterCampaign[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | SubscriberStatus>(
    'ALL',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const publishedPosts = useMemo(
    () => posts.filter((p) => p.status === 'published'),
    [posts],
  );
  const [selectedPostId, setSelectedPostId] = useState<string>('');
  const [campaignSubject, setCampaignSubject] = useState('');
  const [campaignPreview, setCampaignPreview] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!selectedPostId && publishedPosts[0]) {
      setSelectedPostId(publishedPosts[0].id);
    }
  }, [publishedPosts, selectedPostId]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [subRes, campRes] = await Promise.all([
        studioApi.listSubscribers({
          page,
          limit: 20,
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          search: searchQuery,
        }),
        studioApi.listCampaigns(),
      ]);
      setSubscribers(subRes.items);
      setCounts(subRes.counts);
      setTotalPages(subRes.pagination.totalPages);
      setCampaigns(campRes);
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Không thể tải danh sách' : 'Failed to load subscribers',
        message: err instanceof Error ? err.message : 'Unexpected error',
      });
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, searchQuery, showToast, isVi]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const handleExportCsv = async () => {
    try {
      const blob = await studioApi.exportSubscribersCsv();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `the-margin-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'CSV Export Failed',
        message: err instanceof Error ? err.message : 'Unable to export CSV',
      });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await studioApi.deleteSubscriber(id);
      showToast({
        type: 'info',
        title: isVi ? 'Đã xóa người đăng ký' : 'Subscriber Removed',
        message: `#${id}`,
      });
      void loadData();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Delete Failed',
        message: err instanceof Error ? err.message : 'Unable to delete',
      });
    }
  };

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericId = Number(selectedPostId);
    if (!Number.isInteger(numericId) || numericId <= 0) return;

    setSending(true);
    try {
      const campaign = await studioApi.sendPostCampaign({
        postId: numericId,
        subject: campaignSubject.trim() || undefined,
        previewText: campaignPreview.trim() || undefined,
      });
      setCampaignSubject('');
      setCampaignPreview('');
      showToast({
        type: 'success',
        title: isVi ? 'Đã xếp hàng gửi bản tin' : 'Newsletter Queued',
        message: `${campaign.subject} (${campaign.totalRecipients} recipients)`,
      });
      void loadData();
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Gửi bản tin thất bại' : 'Campaign Failed',
        message: err instanceof Error ? err.message : 'Unable to queue campaign',
      });
    } finally {
      setSending(false);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4DC] pb-5">
        <div>
          <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
            {isVi ? 'Phân Phối Bản Tin' : 'Newsletter Engine'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Người Đăng Ký & Chiến Dịch' : 'Subscribers & Dispatches'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void handleExportCsv()}
          className="px-4 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: isVi ? 'Tổng số' : 'Total', val: counts.total },
          { label: 'Active', val: counts.active },
          { label: 'Pending', val: counts.pending },
          { label: 'Unsubscribed', val: counts.unsubscribed },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-[#FFFFFF] border border-[#E4E4DC] p-4"
          >
            <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#8E8F96] block">
              {stat.label}
            </span>
            <span className="text-2xl font-bold font-editorial-mono text-[#111215]">
              {stat.val}
            </span>
          </div>
        ))}
      </div>

      {/* Send Newsletter Campaign for a Post */}
      <section className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-[#EDEDE6] pb-3">
          <Mail className="w-4 h-4 text-[#C93B2B]" />
          <h2 className="text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
            {isVi
              ? 'Gửi Bản Tin Cho Bài Viết Mới'
              : 'Send Newsletter Dispatch for Published Essay'}
          </h2>
        </div>

        <form onSubmit={handleSendCampaign} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-editorial-mono uppercase text-[#585960] mb-1">
              {isVi ? 'Chọn bài viết' : 'Select Essay'}
            </label>
            <select
              value={selectedPostId}
              onChange={(e) => setSelectedPostId(e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs text-[#111215]"
            >
              {publishedPosts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-editorial-mono uppercase text-[#585960] mb-1">
              {isVi ? 'Tiêu đề email (tùy chọn)' : 'Subject override (optional)'}
            </label>
            <input
              type="text"
              value={campaignSubject}
              onChange={(e) => setCampaignSubject(e.target.value)}
              placeholder="New Dispatch: ..."
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs text-[#111215]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-editorial-mono uppercase text-[#585960] mb-1">
              {isVi ? 'Đoạn xem trước (tùy chọn)' : 'Preview text (optional)'}
            </label>
            <input
              type="text"
              value={campaignPreview}
              onChange={(e) => setCampaignPreview(e.target.value)}
              placeholder="Short summary..."
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs text-[#111215]"
            />
          </div>

          <div className="md:col-span-3 flex items-center justify-between pt-2">
            <span className="text-xs font-editorial-mono text-[#8E8F96]">
              {isVi
                ? `Sẽ gửi bất đồng bộ tới ${counts.active} độc giả đã xác nhận.`
                : `Dispatches asynchronously to ${counts.active} active double opt-in subscribers.`}
            </span>
            <button
              type="submit"
              disabled={sending || !selectedPostId}
              className="px-4 py-2 bg-[#C93B2B] hover:bg-[#A82E20] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {sending
                  ? isVi
                    ? 'Đang xếp hàng...'
                    : 'Queuing...'
                  : isVi
                    ? 'Gửi Bản Tin'
                    : 'Send Dispatch'}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* Subscribers List */}
      <section className="space-y-4">
        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 text-xs">
            {(['ALL', 'ACTIVE', 'PENDING', 'UNSUBSCRIBED'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`px-3 py-1 uppercase text-[11px] font-editorial-mono cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#111215] text-white font-bold'
                      : 'text-[#585960] hover:bg-[#F4F4EE]'
                  }`}
                >
                  {st}
                </button>
              ),
            )}
          </div>

          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-[#8E8F96] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder={isVi ? 'Tìm theo email...' : 'Filter by email...'}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] pl-8 pr-3 py-1.5 text-xs text-[#111215]"
            />
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E4E4DC] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#F4F4EE] border-b border-[#E4E4DC] font-editorial-mono uppercase text-[10px] text-[#585960]">
              <tr>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Locale</th>
                <th className="py-3 px-4">Confirmed</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDEDE6]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#8E8F96]">
                    Loading...
                  </td>
                </tr>
              ) : subscribers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#8E8F96]">
                    {isVi ? 'Chưa có người đăng ký nào.' : 'No subscribers found.'}
                  </td>
                </tr>
              ) : (
                subscribers.map((sub) => (
                  <tr key={sub.id} className="hover:bg-[#FBFBF9]">
                    <td className="py-3 px-4 font-editorial-mono text-[#111215]">
                      {sub.email}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-editorial-mono uppercase border ${
                          sub.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : sub.status === 'PENDING'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                        }`}
                      >
                        {sub.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-editorial-mono uppercase text-[#585960]">
                      {sub.locale}
                    </td>
                    <td className="py-3 px-4 font-editorial-mono text-[#8E8F96]">
                      {formatDate(sub.confirmedAt || sub.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(sub.id)}
                        className="p-1 text-[#8E8F96] hover:text-[#C93B2B] cursor-pointer"
                        aria-label="Remove subscriber"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-xs font-editorial-mono">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 border border-[#E4E4DC] bg-[#FFFFFF] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <span>
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 border border-[#E4E4DC] bg-[#FFFFFF] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Recent Campaigns */}
      {campaigns.length > 0 && (
        <section className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
            {isVi ? 'Lịch Sử Gửi Bản Tin' : 'Recent Campaigns'}
          </h3>
          <div className="divide-y divide-[#EDEDE6] text-xs">
            {campaigns.map((c) => (
              <div
                key={c.id}
                className="py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold text-[#111215]">{c.subject}</div>
                  <div className="text-[11px] font-editorial-mono text-[#8E8F96]">
                    {formatDate(c.sentAt || c.createdAt)} · Sent {c.sentCount}/
                    {c.totalRecipients}
                    {c.failedCount > 0 ? ` (${c.failedCount} failed)` : ''}
                  </div>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-editorial-mono uppercase bg-[#F4F4EE] text-[#111215]">
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
