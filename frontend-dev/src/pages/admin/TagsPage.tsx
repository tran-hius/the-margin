import React, { useState, useMemo } from 'react';
import { Plus, Edit2, Trash2, Search, X } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import type { Tag } from '../../types/blog';

export const TagsPage: React.FC = () => {
  const { tags, posts, createTag, updateTag, deleteTag } = useBlog();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [tagName, setTagName] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const filteredTags = useMemo(() => {
    if (!searchQuery.trim()) return tags;
    const q = searchQuery.toLowerCase().trim();
    return tags.filter((t) => t.name.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q));
  }, [tags, searchQuery]);

  const openCreateModal = () => {
    setEditingTag(null);
    setTagName('');
    setModalOpen(true);
  };

  const openEditModal = (t: Tag) => {
    setEditingTag(t);
    setTagName(t.name);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) {
      showToast({
        type: 'error',
        title: isVi ? 'Lỗi Dữ Liệu' : 'Validation Error',
        message: isVi ? 'Tên thẻ không được để trống.' : 'Tag name is required.',
      });
      return;
    }

    if (editingTag) {
      updateTag(editingTag.id, tagName.trim());
      showToast({
        type: 'success',
        title: isVi ? 'Đã Đổi Tên Thẻ' : 'Tag Renamed',
        message: isVi ? `Đã cập nhật thành #${tagName.trim()}` : `Updated to #${tagName.trim()}`,
      });
    } else {
      createTag(tagName.trim());
      showToast({
        type: 'success',
        title: isVi ? 'Đã Tạo Thẻ Mới' : 'Tag Created',
        message: isVi ? `Đã thêm thẻ #${tagName.trim()}` : `Registered #${tagName.trim()}`,
      });
    }
    setModalOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (deleteTargetId) {
      deleteTag(deleteTargetId);
      showToast({
        type: 'info',
        title: isVi ? 'Đã Xóa Thẻ' : 'Tag Removed',
        message: isVi
          ? 'Thẻ đã được xóa khỏi danh mục phân loại.'
          : 'The tag was removed from taxonomy index.',
      });
      setDeleteTargetId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4DC] pb-5">
        <div>
          <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
            {isVi ? 'Chỉ Mục Chủ Đề' : 'Thematic Indices'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Quản Lý Thẻ (Tags)' : 'Taxonomy Tags'}
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isVi ? 'Thêm Thẻ Mới' : 'New Tag'}</span>
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-3 max-w-sm relative">
        <Search className="w-4 h-4 text-[#8E8F96] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={isVi ? 'Lọc thẻ theo tên...' : 'Filter tags by name...'}
          className="w-full pl-7 pr-3 py-1 text-xs text-[#111215] bg-transparent focus:outline-none"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8E8F96] hover:text-[#111215]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTags.map((tag) => {
          const associatedCount = posts.filter((p) => p.tags.includes(tag.name)).length;
          return (
            <div
              key={tag.id}
              className="p-4 bg-[#FFFFFF] border border-[#E4E4DC] hover:border-[#111215] transition-all flex items-center justify-between"
            >
              <div>
                <span className="font-bold text-sm font-editorial-mono text-[#111215] block">
                  #{tag.name}
                </span>
                <span className="text-[11px] font-editorial-mono text-[#8E8F96]">
                  {associatedCount} {isVi ? 'bài viết liên kết' : 'associated dispatches'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(tag)}
                  className="p-1.5 text-[#585960] hover:text-[#111215] hover:bg-[#F4F4EE] cursor-pointer"
                  title={isVi ? 'Sửa thẻ' : 'Edit tag'}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(tag.id)}
                  className="p-1.5 text-[#8E8F96] hover:text-[#C93B2B] hover:bg-[#FDF2F0] cursor-pointer"
                  title={isVi ? 'Xóa thẻ' : 'Delete tag'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111215]/80 flex items-center justify-center p-4 animate-in fade-in"
          role="dialog"
        >
          <div className="bg-[#FFFFFF] border border-[#E4E4DC] max-w-sm w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-[#8E8F96] hover:text-[#111215] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold font-editorial-serif text-[#111215] mb-4">
              {editingTag
                ? isVi
                  ? 'Đổi Tên Thẻ'
                  : 'Rename Tag'
                : isVi
                ? 'Tạo Thẻ Phân Loại Mới'
                : 'Create Taxonomy Tag'}
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                  {isVi ? 'Tên Thẻ *' : 'Tag Label *'}
                </label>
                <input
                  type="text"
                  required
                  value={tagName}
                  onChange={(e) => setTagName(e.target.value)}
                  placeholder={isVi ? 'VD: Hệ Thống Phân Tán' : 'e.g. Distributed Systems'}
                  className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs text-[#111215] focus:outline-none focus:border-[#111215]"
                />
              </div>

              <div className="pt-3 border-t border-[#EDEDE6] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#E4E4DC] text-xs font-semibold uppercase tracking-wider text-[#585960] hover:bg-[#F4F4EE] cursor-pointer"
                >
                  {isVi ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {isVi ? 'Lưu Thẻ' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        title={isVi ? 'Xóa Thẻ Phân Loại' : 'Remove Tag'}
        message={
          isVi
            ? 'Bạn có chắc chắn muốn xóa thẻ này? Thẻ sẽ được gỡ khỏi các bài viết hiện tại.'
            : 'Are you sure you want to delete this taxonomy tag? The tag will be unlinked from existing dispatches.'
        }
        confirmLabel={isVi ? 'Xóa Thẻ' : 'Remove Tag'}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
