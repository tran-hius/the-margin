import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  ArrowUpDown,
  ExternalLink,
  CheckSquare,
  Square,
  X,
  Download,
} from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { exportBlogArchiveZip } from '../../lib/markdownPortability';
import type { Post, PostStatus } from '../../types/blog';

export const PostsManagementPage: React.FC = () => {
  const { posts, categories, deletePost, togglePublishPost, bulkUpdatePosts } = useBlog();
  const { showToast } = useToast();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PostStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'published' | 'views' | 'title'>('updated');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [bulkActionTarget, setBulkActionTarget] = useState<'publish' | 'draft' | 'delete' | null>(null);

  const filteredPosts = useMemo(() => {
    let result = [...posts];

    if (statusFilter !== 'all') {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (categoryFilter !== 'all') {
      result = result.filter((p) => p.categoryId === categoryFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'updated') {
        comparison = new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      } else if (sortBy === 'published') {
        comparison = new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime();
      } else if (sortBy === 'views') {
        comparison = (b.views || 0) - (a.views || 0);
      } else if (sortBy === 'title') {
        comparison = a.title.localeCompare(b.title);
      }
      return sortOrder === 'desc' ? comparison : -comparison;
    });

    return result;
  }, [posts, statusFilter, categoryFilter, searchQuery, sortBy, sortOrder]);

  const handleSelectAll = () => {
    if (selectedIds.length === filteredPosts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredPosts.map((p) => p.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleDeleteConfirm = () => {
    if (deleteTargetId) {
      deletePost(deleteTargetId);
      showToast({
        type: 'info',
        title: isVi ? 'Đã Xóa Bài Viết' : 'Article Removed',
        message: isVi
          ? 'Bài viết đã chọn đã được xóa khỏi cơ sở dữ liệu.'
          : 'The selected article has been purged from the database.',
      });
      setDeleteTargetId(null);
    }
  };

  const handleBulkActionConfirm = () => {
    if (bulkActionTarget && selectedIds.length > 0) {
      bulkUpdatePosts(selectedIds, bulkActionTarget);
      showToast({
        type: 'success',
        title: isVi ? 'Thao Tác Hàng Loạt Hoàn Tất' : 'Bulk Operation Completed',
        message: isVi
          ? `Đã thực hiện thao tác trên ${selectedIds.length} bài viết.`
          : `Successfully executed ${bulkActionTarget} on ${selectedIds.length} articles.`,
      });
      setSelectedIds([]);
      setBulkActionTarget(null);
    }
  };

  const handleTogglePublish = (post: Post) => {
    togglePublishPost(post.id);
    const nextStatus =
      post.status === 'published'
        ? isVi
          ? 'Bản nháp'
          : 'Draft'
        : isVi
        ? 'Đã xuất bản'
        : 'Published';
    showToast({
      type: 'success',
      title: isVi ? `Trạng thái: ${nextStatus}` : `Status: ${nextStatus}`,
      message: isVi
        ? `"${post.title}" đã chuyển sang trạng thái ${nextStatus.toLowerCase()}.`
        : `"${post.title}" is now ${nextStatus.toLowerCase()}.`,
    });
  };

  const getCategoryName = (id: string) => {
    return categories.find((c) => c.id === id)?.name || (isVi ? 'Chung' : 'General');
  };

  const formatDate = (iso: string) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const statusLabel = (s: 'all' | PostStatus) => {
    if (!isVi) return s;
    switch (s) {
      case 'all':
        return 'Tất cả';
      case 'published':
        return 'Đã xuất bản';
      case 'draft':
        return 'Bản nháp';
      case 'scheduled':
        return 'Đã hẹn giờ';
      case 'archived':
        return 'Lưu trữ';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4DC] pb-5">
        <div>
          <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
            {isVi ? 'Quản Lý Kho Lưu Trữ' : 'Corpus Management'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Bài Viết & Chuyên Luận' : 'Articles & Dispatches'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void exportBlogArchiveZip(posts)}
            className="px-3.5 py-2 bg-[#FFFFFF] border border-[#E4E4DC] hover:border-[#111215] text-[#111215] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isVi ? 'Xuất .ZIP' : 'Export .ZIP'}</span>
          </button>
          <Link
            to="/admin/posts/create"
            className="px-4 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{isVi ? 'Viết Bài Mới' : 'Compose Dispatch'}</span>
          </Link>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-[#8E8F96] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isVi
                  ? 'Tìm theo tiêu đề, tóm tắt, đường dẫn (slug)...'
                  : 'Search by title, excerpt, slug...'
              }
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] pl-9 pr-8 py-1.5 text-xs text-[#111215] focus:outline-none focus:border-[#111215]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8F96] hover:text-[#111215]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="sm:col-span-4 flex items-center gap-2">
            <span className="text-[10px] font-editorial-mono uppercase tracking-wider text-[#8E8F96] shrink-0">
              {isVi ? 'Chủ đề:' : 'Topic:'}
            </span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-2 py-1.5 text-xs text-[#111215] focus:outline-none"
            >
              <option value="all">{isVi ? 'Tất Cả Chủ Đề' : 'All Topics'}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 flex items-center justify-end gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#FBFBF9] border border-[#E4E4DC] px-2 py-1.5 text-xs text-[#111215] focus:outline-none"
            >
              <option value="updated">{isVi ? 'Xếp: Mới cập nhật' : 'Sort: Updated'}</option>
              <option value="published">{isVi ? 'Xếp: Ngày xuất bản' : 'Sort: Published'}</option>
              <option value="views">{isVi ? 'Xếp: Lượt xem' : 'Sort: Views'}</option>
              <option value="title">{isVi ? 'Xếp: Tiêu đề' : 'Sort: Title'}</option>
            </select>

            <button
              onClick={() => setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc')}
              className="p-1.5 border border-[#E4E4DC] bg-[#FBFBF9] text-[#585960] hover:text-[#111215]"
              title={`Order: ${sortOrder}`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-[#EDEDE6] flex flex-wrap items-center justify-between gap-3 text-xs font-editorial-sans">
          <div className="flex items-center space-x-1">
            {(['all', 'published', 'draft', 'archived'] as const).map((status) => {
              const count =
                status === 'all'
                  ? posts.length
                  : posts.filter((p) => p.status === status).length;
              return (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1 text-xs font-medium uppercase tracking-wider transition-colors cursor-pointer ${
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

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 animate-in fade-in">
              <span className="text-xs font-editorial-mono text-[#111215] font-semibold">
                {selectedIds.length} {isVi ? 'đã chọn:' : 'selected:'}
              </span>
              <button
                onClick={() => setBulkActionTarget('publish')}
                className="px-2.5 py-1 text-[11px] font-semibold uppercase bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer"
              >
                {isVi ? 'Xuất Bản Tất Cả' : 'Publish All'}
              </button>
              <button
                onClick={() => setBulkActionTarget('draft')}
                className="px-2.5 py-1 text-[11px] font-semibold uppercase bg-amber-700 text-white hover:bg-amber-800 transition-colors cursor-pointer"
              >
                {isVi ? 'Chuyển Bản Nháp' : 'Set Draft'}
              </button>
              <button
                onClick={() => setBulkActionTarget('delete')}
                className="px-2.5 py-1 text-[11px] font-semibold uppercase bg-[#C93B2B] text-white hover:bg-[#A82E20] transition-colors cursor-pointer"
              >
                {isVi ? 'Xóa' : 'Delete'}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E4E4DC] overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#E4E4DC] bg-[#FBFBF9] text-[#8E8F96] font-editorial-mono uppercase tracking-wider text-[10px]">
              <th className="p-3 w-10 text-center">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="cursor-pointer text-[#8E8F96] hover:text-[#111215]"
                  aria-label="Select all"
                >
                  {selectedIds.length > 0 && selectedIds.length === filteredPosts.length ? (
                    <CheckSquare className="w-4 h-4 text-[#111215]" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              </th>
              <th className="p-3">{isVi ? 'Tiêu Đề & Đường Dẫn' : 'Title & Summary'}</th>
              <th className="p-3">{isVi ? 'Chuyên Mục' : 'Category'}</th>
              <th className="p-3">{isVi ? 'Trạng Thái' : 'Status'}</th>
              <th className="p-3">{isVi ? 'Lượt Xem' : 'Views'}</th>
              <th className="p-3">{isVi ? 'Cập Nhật' : 'Updated'}</th>
              <th className="p-3 text-right">{isVi ? 'Thao Tác' : 'Operations'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDEDE6]">
            {filteredPosts.length > 0 ? (
              filteredPosts.map((post) => {
                const isSelected = selectedIds.includes(post.id);
                return (
                  <tr
                    key={post.id}
                    className={`hover:bg-[#FBFBF9]/80 transition-colors ${
                      isSelected ? 'bg-[#F4F4EE]/60' : ''
                    }`}
                  >
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggleSelectOne(post.id)}
                        className="cursor-pointer text-[#8E8F96] hover:text-[#111215]"
                        aria-label={`Select ${post.title}`}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-[#111215]" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>

                    <td className="p-3 max-w-md">
                      <Link
                        to={`/admin/posts/${post.id}/edit`}
                        className="font-bold text-sm font-editorial-serif text-[#111215] hover:text-[#C93B2B] transition-colors block truncate"
                      >
                        {post.title}
                      </Link>
                      <span className="text-[11px] font-editorial-mono text-[#8E8F96] block truncate">
                        /{post.slug}
                      </span>
                    </td>

                    <td className="p-3 font-editorial-sans text-[#585960]">
                      <span className="px-1.5 py-0.5 bg-[#F4F4EE] border border-[#E4E4DC] text-[10px] font-semibold uppercase">
                        {getCategoryName(post.categoryId)}
                      </span>
                    </td>

                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(post)}
                        title={
                          isVi
                            ? 'Nhấn để chuyển đổi Xuất bản / Bản nháp'
                            : 'Click to toggle publish/draft'
                        }
                        className={`px-2 py-0.5 text-[10px] uppercase font-semibold border cursor-pointer transition-colors ${
                          post.status === 'published'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : post.status === 'draft'
                            ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                        }`}
                      >
                        {statusLabel(post.status)}
                      </button>
                    </td>

                    <td className="p-3 font-editorial-mono text-[#585960]">
                      {post.views.toLocaleString()}
                    </td>

                    <td className="p-3 font-editorial-mono text-[#8E8F96]">
                      {formatDate(post.updatedAt)}
                    </td>

                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {post.status === 'published' && (
                          <Link
                            to={`/blog/${post.slug}`}
                            target="_blank"
                            className="p-1.5 text-[#8E8F96] hover:text-[#111215] hover:bg-[#F4F4EE]"
                            title={isVi ? 'Xem bài viết công khai' : 'View live essay'}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}

                        <Link
                          to={`/admin/posts/${post.id}/edit`}
                          className="p-1.5 text-[#585960] hover:text-[#111215] hover:bg-[#F4F4EE]"
                          title={isVi ? 'Chỉnh sửa bài viết' : 'Edit article'}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>

                        <button
                          type="button"
                          onClick={() => setDeleteTargetId(post.id)}
                          className="p-1.5 text-[#8E8F96] hover:text-[#C93B2B] hover:bg-[#FDF2F0] cursor-pointer"
                          title={isVi ? 'Xóa bài viết' : 'Delete article'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="p-10 text-center text-[#8E8F96] font-editorial-serif">
                  {isVi
                    ? 'Không tìm thấy bài viết nào khớp với bộ lọc.'
                    : 'No dispatches found matching criteria.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        title={isVi ? 'Xác Nhận Xóa Bài Viết' : 'Purge Dispatch'}
        message={
          isVi
            ? 'Bạn có chắc chắn muốn xóa bài viết này? Thao tác này không thể hoàn tác và mọi bình luận liên quan sẽ bị xóa.'
            : 'Are you certain you want to delete this article? This action cannot be reversed, and all associated reader commentary will be removed.'
        }
        confirmLabel={isVi ? 'Xóa Bài Viết' : 'Purge Article'}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTargetId(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(bulkActionTarget)}
        title={isVi ? 'Thực Hiện Thao Tác Hàng Loạt' : 'Execute Bulk Action'}
        message={
          isVi
            ? `Bạn sắp thực hiện thao tác trên ${selectedIds.length} bài viết đã chọn. Bạn có muốn tiếp tục?`
            : `You are about to perform "${bulkActionTarget}" on ${selectedIds.length} articles. Do you wish to proceed?`
        }
        confirmLabel={isVi ? 'Xác Nhận Thực Hiện' : `Proceed with ${bulkActionTarget}`}
        isDestructive={bulkActionTarget === 'delete'}
        onConfirm={handleBulkActionConfirm}
        onCancel={() => setBulkActionTarget(null)}
      />
    </div>
  );
};
