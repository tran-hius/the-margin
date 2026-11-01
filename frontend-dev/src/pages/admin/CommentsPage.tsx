import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Check, X, Trash2, Search, ExternalLink } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import type { Comment, CommentStatus } from '../../types/blog';

export const CommentsPage: React.FC = () => {
  const { comments, posts, updateCommentStatus, deleteComment } = useBlog();
  const { showToast } = useToast();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';

  const [statusFilter, setStatusFilter] = useState<'all' | CommentStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const getPost = (postId: string) => {
    return posts.find(
      (p) => p.id === postId || `post-${p.id}` === postId || p.id === postId.replace('post-', '')
    );
  };

  const filteredComments = useMemo(() => {
    let result = [...comments];

    if (statusFilter !== 'all') {
      result = result.filter((c) => c.status === statusFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (c) =>
          c.authorName.toLowerCase().includes(q) ||
          c.authorEmail.toLowerCase().includes(q) ||
          c.content.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return result;
  }, [comments, statusFilter, searchQuery]);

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
    }
  };

  const handleStatusChange = (comment: Comment, newStatus: CommentStatus) => {
    updateCommentStatus(comment.id, newStatus);
    showToast({
      type: 'success',
      title: isVi
        ? `Trạng thái: ${statusLabel(newStatus).toUpperCase()}`
        : `Status: ${newStatus.toUpperCase()}`,
      message: isVi
        ? `Bình luận của ${comment.authorName} đã chuyển sang ${statusLabel(newStatus).toLowerCase()}.`
        : `Comment from ${comment.authorName} marked as ${newStatus}.`,
    });
  };

  const handleDeleteConfirm = () => {
    if (deleteTargetId) {
      deleteComment(deleteTargetId);
      showToast({
        type: 'info',
        title: isVi ? 'Đã Xóa Bình Luận' : 'Comment Purged',
        message: isVi
          ? 'Bình luận của độc giả đã được xóa khỏi hệ thống.'
          : 'The reader remark has been eliminated.',
      });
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
          {comments.filter((c) => c.status === 'pending').length}{' '}
          {isVi ? 'bình luận đang chờ phê duyệt' : 'remarks pending human review'}
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-1 text-xs font-editorial-sans">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => {
            const count =
              status === 'all'
                ? comments.length
                : comments.filter((c) => c.status === status).length;
            return (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 uppercase tracking-wider text-xs font-medium cursor-pointer transition-colors ${
                  statusFilter === status
                    ? 'bg-[#111215] text-[#FBFBF9] font-bold'
                    : 'text-[#585960] hover:bg-[#F4F4EE]'
                }`}
              >
                {statusLabel(status)} ({count})
              </button>
            );
          })}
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

      <div className="space-y-4">
        {filteredComments.length > 0 ? (
          filteredComments.map((comment) => {
            const post = getPost(comment.postId);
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
                    {comment.authorAvatar ? (
                      <img
                        src={comment.authorAvatar}
                        alt={comment.authorName}
                        className="w-8 h-8 rounded-full object-cover border border-[#E4E4DC]"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-[#111215] text-white flex items-center justify-center font-bold text-xs font-editorial-mono">
                        {comment.authorName.charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-[#111215]">
                          {comment.authorName}
                        </span>
                        <span className="text-[11px] font-editorial-mono text-[#8E8F96]">
                          &lt;{comment.authorEmail}&gt;
                        </span>
                      </div>
                      <span className="text-[10px] font-editorial-mono text-[#8E8F96]">
                        {formatDate(comment.createdAt)}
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
                        <span className="truncate max-w-[180px] font-medium">{post.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </Link>
                    )}
                  </div>
                </div>

                <p className="text-sm font-editorial-serif text-[#27282D] leading-relaxed">
                  {comment.content}
                </p>

                <div className="pt-2 flex items-center justify-end gap-2">
                  {comment.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(comment, 'approved')}
                      className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isVi ? 'Phê Duyệt' : 'Approve'}</span>
                    </button>
                  )}

                  {comment.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(comment, 'rejected')}
                      className="px-3 py-1 bg-zinc-200 hover:bg-zinc-300 text-zinc-800 text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>{isVi ? 'Từ Chối' : 'Reject'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(comment.id)}
                    className="p-1 text-[#8E8F96] hover:text-[#C93B2B] cursor-pointer"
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

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        title={isVi ? 'Xóa Bình Luận' : 'Purge Commentary'}
        message={
          isVi
            ? 'Bạn có chắc chắn muốn xóa bình luận này khỏi hệ thống? Thao tác này không thể hoàn tác.'
            : 'Are you certain you wish to purge this reader comment from records? This action cannot be undone.'
        }
        confirmLabel={isVi ? 'Xóa Bình Luận' : 'Purge Comment'}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
