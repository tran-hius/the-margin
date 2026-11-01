import React, { useState } from 'react';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import type { Category } from '../../types/blog';

export const CategoriesPage: React.FC = () => {
  const { categories, posts, createCategory, updateCategory, deleteCategory, fetchCategoryById } = useBlog();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setDescription('');
    setModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
    setModalOpen(true);
    void fetchCategoryById(cat.id).then((fresh) => {
      if (fresh) {
        setName(fresh.name);
        setSlug(fresh.slug);
        setDescription(fresh.description);
      }
    });
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^\w\s-]/g, '')
          .replace(/[\s_-]+/g, '-')
      );
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) {
      showToast({
        type: 'error',
        title: isVi ? 'Lỗi Dữ Liệu' : 'Validation Error',
        message: isVi
          ? 'Tên chuyên mục và đường dẫn (slug) là bắt buộc.'
          : 'Category name and slug are both mandatory.',
      });
      return;
    }

    if (editingCategory) {
      updateCategory(editingCategory.id, {
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
      });
      showToast({
        type: 'success',
        title: isVi ? 'Đã Cập Nhật Chuyên Mục' : 'Category Updated',
        message: isVi ? `Đã cập nhật "${name.trim()}".` : `Updated "${name.trim()}".`,
      });
    } else {
      createCategory({
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
      });
      showToast({
        type: 'success',
        title: isVi ? 'Đã Tạo Chuyên Mục' : 'Category Created',
        message: isVi
          ? `Đã thêm chuyên mục mới "${name.trim()}".`
          : `Added new category "${name.trim()}".`,
      });
    }

    setModalOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (deleteTargetId) {
      const success = deleteCategory(deleteTargetId);
      if (success) {
        showToast({
          type: 'info',
          title: isVi ? 'Đã Xóa Chuyên Mục' : 'Category Removed',
          message: isVi
            ? 'Chuyên mục đã được xóa khỏi hệ thống phân loại.'
            : 'The category taxonomy was successfully purged.',
        });
      } else {
        showToast({
          type: 'error',
          title: isVi ? 'Không Thể Xóa Chuyên Mục' : 'Cannot Delete Category',
          message: isVi
            ? 'Vẫn còn bài viết thuộc chuyên mục này. Vui lòng chuyển hoặc xóa bài viết trước.'
            : 'Articles are still assigned to this category. Reassign or delete those dispatches first.',
        });
      }
      setDeleteTargetId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4DC] pb-5">
        <div>
          <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
            {isVi ? 'Cấu Trúc Phân Loại' : 'Taxonomy Architecture'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Chuyên Mục Chủ Đề' : 'Topic Categories'}
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isVi ? 'Thêm Chuyên Mục' : 'New Category'}</span>
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E4E4DC] overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#E4E4DC] bg-[#FBFBF9] text-[#8E8F96] font-editorial-mono uppercase tracking-wider text-[10px]">
              <th className="p-4">{isVi ? 'Tên Chuyên Mục' : 'Category Name'}</th>
              <th className="p-4">{isVi ? 'Đường Dẫn (Slug)' : 'Slug Identifier'}</th>
              <th className="p-4">{isVi ? 'Mô Tả' : 'Description'}</th>
              <th className="p-4">{isVi ? 'Số Bài Viết' : 'Dispatches'}</th>
              <th className="p-4 text-right">{isVi ? 'Thao Tác' : 'Operations'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDEDE6]">
            {categories.map((cat) => {
              const postCount = posts.filter((p) => p.categoryId === cat.id).length;
              return (
                <tr key={cat.id} className="hover:bg-[#FBFBF9] transition-colors">
                  <td className="p-4 font-bold font-editorial-serif text-sm text-[#111215]">
                    {cat.name}
                  </td>
                  <td className="p-4 font-editorial-mono text-[#585960]">
                    /{cat.slug}
                  </td>
                  <td className="p-4 font-editorial-serif text-[#585960] max-w-sm">
                    {cat.description || '—'}
                  </td>
                  <td className="p-4 font-editorial-mono text-[#111215]">
                    <span className="px-2 py-0.5 bg-[#F4F4EE] border border-[#E4E4DC] text-[10px] font-semibold">
                      {postCount} {isVi ? 'bài viết' : 'essays'}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(cat)}
                        className="p-1.5 text-[#585960] hover:text-[#111215] hover:bg-[#F4F4EE] cursor-pointer"
                        title={isVi ? 'Sửa chuyên mục' : 'Edit category'}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(cat.id)}
                        className="p-1.5 text-[#8E8F96] hover:text-[#C93B2B] hover:bg-[#FDF2F0] cursor-pointer"
                        title={isVi ? 'Xóa chuyên mục' : 'Delete category'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111215]/80 flex items-center justify-center p-4 animate-in fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFFFF] border border-[#E4E4DC] max-w-md w-full p-6 shadow-2xl relative text-left">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-[#8E8F96] hover:text-[#111215] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold font-editorial-serif text-[#111215] mb-4">
              {editingCategory
                ? isVi
                  ? 'Chỉnh Sửa Chuyên Mục'
                  : 'Modify Category'
                : isVi
                ? 'Tạo Chuyên Mục Mới'
                : 'Establish New Category'}
            </h3>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold font-editorial-sans uppercase tracking-wider text-[#111215] mb-1">
                  {isVi ? 'Tên Chuyên Mục *' : 'Category Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder={isVi ? 'VD: Hệ Thống Phân Tán' : 'e.g. Distributed Systems'}
                  className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs text-[#111215] focus:outline-none focus:border-[#111215]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold font-editorial-sans uppercase tracking-wider text-[#111215] mb-1">
                  {isVi ? 'Đường Dẫn (Slug) *' : 'Slug Identifier *'}
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. distributed-systems"
                  className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs font-editorial-mono text-[#111215] focus:outline-none focus:border-[#111215]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold font-editorial-sans uppercase tracking-wider text-[#111215] mb-1">
                  {isVi ? 'Mô Tả Chuyên Mục' : 'Scope & Description'}
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isVi
                      ? 'Mô tả ngắn gọn các chủ đề thuộc chuyên mục này...'
                      : 'Summarize what topics belong under this taxonomy umbrella...'
                  }
                  className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-3 text-xs font-editorial-serif text-[#111215] focus:outline-none focus:border-[#111215] resize-none"
                />
              </div>

              <div className="pt-4 border-t border-[#EDEDE6] flex items-center justify-end gap-3">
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
                  {editingCategory
                    ? isVi
                      ? 'Cập Nhật'
                      : 'Update Category'
                    : isVi
                    ? 'Tạo Chuyên Mục'
                    : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        title={isVi ? 'Xóa Chuyên Mục' : 'Purge Category'}
        message={
          isVi
            ? 'Bạn có chắc chắn muốn xóa chuyên mục này? (Lưu ý: Không thể xóa chuyên mục đang có bài viết).'
            : 'Are you sure you wish to delete this category? (Note: Categories with active dispatches assigned cannot be purged).'
        }
        confirmLabel={isVi ? 'Xóa Chuyên Mục' : 'Purge Category'}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
