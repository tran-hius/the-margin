import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  X,
  Trash2,
  Search,
  ExternalLink,
  Reply,
  ShieldAlert,
  Send,
  CheckSquare,
  Square,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import {
  useAdminComments,
  useCommentMutations,
} from '../../hooks/useComments';
import type { Comment, CommentStatus } from '../../types/blog';

export const CommentsPage: React.FC = () => {
  const { posts, settings } = useBlog();
  const { showToast } = useToast();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';

  const [statusFilter, setStatusFilter] = useState<'all' | CommentStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
      setSelectedIds([]);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const { comments, counts, pagination, isLoading } = useAdminComments({
    page,
    limit: 20,
    status: statusFilter,
    search: debouncedSearch,
  });

  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  const {
    updateCommentStatus,
    replyToComment,
    bulkModerateComments,
    deleteComment,
    isUpdating,
  } = useCommentMutations();

  const getPost = (comment: Comment) => {
    if (comment.postSlug && comment.postTitle) {
      return { slug: comment.postSlug, title: comment.postTitle };
    }
    const found = posts.find((p) => p.id === comment.postId);
    return found ? { slug: found.slug, title: found.title } : null;
  };

  const statusLabel = (s: 'all' | CommentStatus) => {
    if (!isVi) return s;
    switch (s) {
      case 'all':
        return 'Tất cả';
      case 'pending':
        return 'Chờ duyệt';
      case 'approved':
        return 'Đã duyệt';
      case 'rejected':
        return 'Từ chối';
      case 'spam':
        return 'Spam';
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === comments.length && comments.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(comments.map((c) => c.id));
    }
  };

  const handleStatusChange = async (
    comment: Comment,
    newStatus: CommentStatus,
  ) => {
    try {
      await updateCommentStatus(comment.id, newStatus);
      showToast({
        type: 'success',
        title: isVi
          ? `Trạng thái: ${statusLabel(newStatus).toUpperCase()}`
          : `Status: ${newStatus.toUpperCase()}`,
        message: isVi
          ? `Bình luận của ${comment.authorName} đã chuyển sang ${statusLabel(newStatus).toLowerCase()}.`
          : `Comment from ${comment.authorName} marked as ${newStatus}.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Cập nhật thất bại' : 'Update Failed',
        message: err instanceof Error ? err.message : 'Unable to update status.',
      });
    }
  };

  const handleBulkAction = async (
    action: 'APPROVE' | 'REJECT' | 'SPAM' | 'DELETE',
  ) => {
    if (selectedIds.length === 0) return;
    try {
      const res = await bulkModerateComments(selectedIds, action);
      setSelectedIds([]);
      showToast({
        type: 'success',
        title: isVi ? 'Đã xử lý hàng loạt' : 'Bulk Action Completed',
        message: isVi
          ? `Đã áp dụng thao tác cho ${res.affected} bình luận.`
          : `Updated ${res.affected} comments.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Thao tác hàng loạt thất bại' : 'Bulk Action Failed',
        message: err instanceof Error ? err.message : 'Bulk moderation failed.',
      });
    }
  };

  const handleReplySubmit = async (parentComment: Comment) => {
    if (!replyContent.trim()) return;
    try {
      await replyToComment(
        parentComment.id,
        replyContent.trim(),
        settings.authorName,
        settings.authorAvatar,
      );
      setReplyContent('');
      setReplyingToId(null);
      showToast({
        type: 'success',
        title: isVi ? 'Đã gửi phản hồi tác giả' : 'Author Reply Published',
        message: isVi
          ? `Phản hồi cho ${parentComment.authorName} đã được hiển thị công khai.`
          : `Your author reply to ${parentComment.authorName} is now live.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Gửi phản hồi thất bại' : 'Reply Failed',
        message: err instanceof Error ? err.message : 'Unable to send reply.',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTargetId) return;
    try {
      await deleteComment(deleteTargetId);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTargetId));
      showToast({
        type: 'info',
        title: isVi ? 'Đã Xóa Bình Luận' : 'Comment Purged',
        message: isVi
          ? 'Bình luận của độc giả đã được xóa vĩnh viễn khỏi cơ sở dữ liệu.'
          : 'The reader remark has been permanently deleted.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Xóa thất bại' : 'Delete Failed',
        message: err instanceof Error ? err.message : 'Unable to delete comment.',
      });
    } finally {
      setDeleteTargetId(null);
    }
  };

  const formatDate = (iso: string) => {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const countForTab = (tab: 'all' | CommentStatus): number => {
    switch (tab) {
      case 'all':
        return counts.total;
      case 'pending':
        return counts.pending;
      case 'approved':
        return counts.approved;
      case 'rejected':
        return counts.rejected;
      case 'spam':
        return counts.spam;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4DC] pb-5">
        <div>
          <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
            {isVi ? 'Thảo Luận Độc Giả' : 'Reader Correspondence'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Kiểm Duyệt Bình Luận' : 'Commentary Moderation'}
          </h1>
        </div>

        <div className="text-xs font-editorial-mono text-[#8E8F96]">
          {counts.pending}{' '}
          {isVi ? 'bình luận đang chờ phê duyệt' : 'remarks pending human review'}
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 text-xs font-editorial-sans">
          {(['all', 'pending', 'approved', 'rejected', 'spam'] as const).map(
            (status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setPage(1);
                  setSelectedIds([]);
                }}
                className={`px-3 py-1 uppercase tracking-wider text-xs font-medium cursor-pointer transition-colors ${
                  statusFilter === status
                    ? 'bg-[#111215] text-[#FBFBF9] font-bold'
                    : 'text-[#585960] hover:bg-[#F4F4EE]'
                }`}
              >
                {statusLabel(status)} ({countForTab(status)})
              </button>
            ),
          )}
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 text-[#8E8F96] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isVi
                ? 'Tìm theo tên độc giả, email, nội dung...'
                : 'Search by author, email, content...'
            }
            className="w-full bg-[#FBFBF9] border border-[#E4E4DC] pl-8 pr-3 py-1.5 text-xs text-[#111215] focus:outline-none"
          />
        </div>
      </div>

      {comments.length > 0 && (
        <div className="bg-[#FBFBF9] border border-[#E4E4DC] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={toggleSelectAll}
            className="inline-flex items-center gap-2 text-[#111215] font-medium cursor-pointer"
          >
            {selectedIds.length === comments.length ? (
              <CheckSquare className="w-4 h-4 text-[#C93B2B]" />
            ) : (
              <Square className="w-4 h-4 text-[#8E8F96]" />
            )}
            <span>
              {selectedIds.length > 0
                ? isVi
                  ? `Đã chọn ${selectedIds.length} bình luận`
                  : `${selectedIds.length} selected`
                : isVi
                  ? 'Chọn tất cả'
                  : 'Select all'}
            </span>
          </button>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleBulkAction('APPROVE')}
                className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {isVi ? 'Duyệt hàng loạt' : 'Bulk Approve'}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleBulkAction('REJECT')}
                className="px-2.5 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 text-[11px] font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {isVi ? 'Từ chối' : 'Reject'}
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleBulkAction('SPAM')}
                className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                Spam
              </button>
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleBulkAction('DELETE')}
                className="px-2.5 py-1 bg-[#C93B2B] hover:bg-[#A82E20] text-white text-[11px] font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {isVi ? 'Xóa đã chọn' : 'Delete Selected'}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="space-y-4">
        {isLoading ? (
          <div className="p-12 text-center bg-[#FFFFFF] border border-[#E4E4DC] text-[#8E8F96] font-editorial-mono text-xs">
            {isVi ? 'Đang tải bình luận từ máy chủ...' : 'Loading comments...'}
          </div>
        ) : comments.length > 0 ? (
          comments.map((comment) => {
            const post = getPost(comment);
            const isSelected = selectedIds.includes(comment.id);
            const isReplying = replyingToId === comment.id;

            return (
              <div
                key={comment.id}
                className={`bg-[#FFFFFF] border p-5 transition-all text-left space-y-3 ${
                  comment.status === 'pending'
                    ? 'border-[#C93B2B] bg-[#FDF2F0]/20'
                    : 'border-[#E4E4DC]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EDEDE6] pb-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleSelect(comment.id)}
                      className="text-[#8E8F96] hover:text-[#111215] cursor-pointer"
                      aria-label="Select comment"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-[#C93B2B]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>

                    {comment.authorAvatar ? (
                      <img
                        src={comment.authorAvatar}
                        alt={comment.authorName}
                        className="w-8 h-8 rounded-full object-cover border border-[#E4E4DC]"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-[#111215] text-white flex items-center justify-center font-bold text-xs font-editorial-mono">
                        {comment.authorName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs text-[#111215]">
                          {comment.authorName}
                        </span>
                        {comment.isAdminReply && (
                          <span className="px-1.5 py-0.5 bg-[#111215] text-[#FBFBF9] text-[10px] font-editorial-mono uppercase tracking-wider">
                            {isVi ? 'Tác giả' : 'Author'}
                          </span>
                        )}
                        {comment.authorEmail && (
                          <span className="text-[11px] font-editorial-mono text-[#8E8F96]">
                            &lt;{comment.authorEmail}&gt;
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-editorial-mono text-[#8E8F96]">
                        {formatDate(comment.createdAt)}
                        {comment.parentId ? ` · Reply #${comment.parentId}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold uppercase border ${
                        comment.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : comment.status === 'pending'
                            ? 'bg-[#FDF2F0] text-[#C93B2B] border-[#F2C5C0]'
                            : comment.status === 'spam'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {statusLabel(comment.status)}
                    </span>

                    {post && (
                      <Link
                        to={`/blog/${post.slug}#comments`}
                        target="_blank"
                        className="text-[11px] font-editorial-sans text-[#585960] hover:text-[#C93B2B] flex items-center gap-1"
                        title={post.title}
                      >
                        <span className="truncate max-w-[180px] font-medium">
                          {post.title}
                        </span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </Link>
                    )}
                  </div>
                </div>

                <p className="text-sm font-editorial-serif text-[#27282D] leading-relaxed whitespace-pre-wrap">
                  {comment.content}
                </p>

                {isReplying && (
                  <div className="bg-[#FBFBF9] border border-[#E4E4DC] p-3 space-y-2">
                    <textarea
                      rows={3}
                      value={replyContent}
                      onChange={(e) => setReplyContent(e.target.value)}
                      placeholder={
                        isVi
                          ? 'Viết phản hồi với tư cách tác giả...'
                          : 'Write an official author reply...'
                      }
                      className="w-full bg-[#FFFFFF] border border-[#E4E4DC] p-2.5 text-xs font-editorial-serif text-[#111215] focus:outline-none focus:border-[#111215]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingToId(null);
                          setReplyContent('');
                        }}
                        className="px-3 py-1 text-xs text-[#585960] hover:text-[#111215] cursor-pointer"
                      >
                        {isVi ? 'Hủy' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        disabled={isUpdating || !replyContent.trim()}
                        onClick={() => void handleReplySubmit(comment)}
                        className="px-3 py-1 bg-[#111215] hover:bg-[#C93B2B] text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3 h-3" />
                        <span>{isVi ? 'Đăng Phản Hồi' : 'Post Reply'}</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingToId(isReplying ? null : comment.id);
                      setReplyContent('');
                    }}
                    className="px-3 py-1 border border-[#E4E4DC] hover:border-[#111215] text-[#111215] text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                  >
                    <Reply className="w-3.5 h-3.5" />
                    <span>{isVi ? 'Trả Lời' : 'Reply'}</span>
                  </button>

                  {comment.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => void handleStatusChange(comment, 'approved')}
                      className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isVi ? 'Phê Duyệt' : 'Approve'}</span>
                    </button>
                  )}

                  {comment.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => void handleStatusChange(comment, 'rejected')}
                      className="px-3 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{isVi ? 'Từ Chối' : 'Reject'}</span>
                    </button>
                  )}

                  {comment.status !== 'spam' && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => void handleStatusChange(comment, 'spam')}
                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>Spam</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => setDeleteTargetId(comment.id)}
                    className="p-1 text-[#8E8F96] hover:text-[#C93B2B] cursor-pointer disabled:opacity-50"
                    title={isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-12 text-center bg-[#FFFFFF] border border-[#E4E4DC] text-[#8E8F96] font-editorial-serif">
            {isVi
              ? 'Không có bình luận nào khớp với bộ lọc hiện tại.'
              : 'No remarks discovered under current filter criteria.'}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="pt-4 border-t border-[#E4E4DC] flex items-center justify-between text-xs font-editorial-mono">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              setSelectedIds([]);
            }}
            className="px-3 py-1.5 border border-[#E4E4DC] bg-[#FFFFFF] text-[#111215] hover:border-[#111215] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>{isVi ? 'Trang trước' : 'Previous'}</span>
          </button>

          <span className="text-[#585960]">
            {isVi ? 'Trang' : 'Page'} {page} / {totalPages}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              setSelectedIds([]);
            }}
            className="px-3 py-1.5 border border-[#E4E4DC] bg-[#FFFFFF] text-[#111215] hover:border-[#111215] disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{isVi ? 'Trang sau' : 'Next'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        title={isVi ? 'Xóa Bình Luận' : 'Purge Commentary'}
        message={
          isVi
            ? 'Bạn có chắc chắn muốn xóa bình luận này khỏi hệ thống? Thao tác này không thể hoàn tác.'
            : 'Are you certain you wish to purge this reader comment from records? This action cannot be undone.'
        }
        confirmLabel={isVi ? 'Xóa Bình Luận' : 'Purge Comment'}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
