import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, Globe, User, Share2, Search as SearchIcon, Sparkles } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import type { BlogSettings } from '../../types/blog';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetToSampleData } = useBlog();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const [formData, setFormData] = useState<BlogSettings>(settings);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleChange = (field: keyof BlogSettings, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (group: 'socialLinks' | 'seo', field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [group]: {
        ...prev[group],
        [field]: value,
      },
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    setTimeout(() => {
      updateSettings(formData);
      setIsSaving(false);
      showToast({
        type: 'success',
        title: isVi ? 'Đã Lưu Cài Đặt' : 'Settings Synchronized',
        message: isVi
          ? 'Thông số tạp chí đã được cập nhật trên toàn bộ giao diện.'
          : 'Publication parameters successfully updated across all layouts.',
      });
    }, 300);
  };

  const handleResetConfirm = () => {
    resetToSampleData();
    setFormData(settings);
    showToast({
      type: 'info',
      title: isVi ? 'Đã Khôi Phục Dữ Liệu Mẫu' : 'Database Reset',
      message: isVi
        ? 'Đã khôi phục các bài viết, chuyên mục, thẻ và cài đặt mặc định.'
        : 'Restored initial sample dispatches, categories, tags, and settings.',
    });
    setResetDialogOpen(false);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4DC] pb-5">
        <div>
          <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
            {isVi ? 'Cấu Hình Hệ Thống' : 'System Configuration'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Thông Số Tạp Chí' : 'Journal Parameters'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setResetDialogOpen(true)}
            className="px-3 py-1.5 border border-[#E4E4DC] text-[#585960] hover:text-[#C93B2B] hover:bg-[#FDF2F0] text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isVi ? 'Khôi Phục Dữ Liệu Mẫu' : 'Reset Demo Data'}</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#EDEDE6] pb-3 text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
            <Globe className="w-4 h-4 text-[#C93B2B]" />
            <span>{isVi ? 'Thương Hiệu & Tiêu Đề Tạp Chí' : 'Publication Brand & Masthead'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi ? 'Tên Tạp Chí *' : 'Journal Name *'}
              </label>
              <input
                type="text"
                required
                value={formData.blogName}
                onChange={(e) => handleChange('blogName', e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-sans text-[#111215] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi ? 'Địa Điểm / Trụ Sở' : 'Location Monogram'}
              </label>
              <input
                type="text"
                value={formData.authorLocation}
                onChange={(e) => handleChange('authorLocation', e.target.value)}
                placeholder="e.g. Zurich & TP. Hồ Chí Minh"
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-sans text-[#111215] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Khẩu Hiệu (Tagline)' : 'Masthead Tagline'}
            </label>
            <input
              type="text"
              value={formData.blogTagline}
              onChange={(e) => handleChange('blogTagline', e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-serif text-[#111215] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Mô Tả Chi Tiết & Tuyên Ngôn Tạp Chí' : 'Full Journal Manifesto & Scope'}
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2.5 text-xs font-editorial-serif text-[#111215] focus:outline-none resize-none leading-relaxed"
            />
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#EDEDE6] pb-3 text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
            <User className="w-4 h-4 text-[#C93B2B]" />
            <span>{isVi ? 'Thông Tin Tác Giả' : 'Author Monograph & Credentials'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi ? 'Họ Tên Tác Giả' : 'Author Full Name'}
              </label>
              <input
                type="text"
                value={formData.authorName}
                onChange={(e) => handleChange('authorName', e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi ? 'Chức Danh / Vai Trò' : 'Editorial Title / Role'}
              </label>
              <input
                type="text"
                value={formData.authorRole}
                onChange={(e) => handleChange('authorRole', e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Đường Dẫn Ảnh Chân Dung Tác Giả' : 'Author Portrait Image URL'}
            </label>
            <div className="flex items-center gap-3">
              <img
                src={formData.authorAvatar}
                alt="Avatar"
                className="w-10 h-10 object-cover grayscale border border-[#E4E4DC] shrink-0"
              />
              <input
                type="text"
                value={formData.authorAvatar}
                onChange={(e) => handleChange('authorAvatar', e.target.value)}
                className="flex-1 bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-mono text-[#111215] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Tiểu Sử Tóm Tắt' : 'Author Biography (Short)'}
            </label>
            <textarea
              rows={3}
              value={formData.authorBio}
              onChange={(e) => handleChange('authorBio', e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2.5 text-xs font-editorial-serif text-[#111215] focus:outline-none resize-none leading-relaxed"
            />
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#EDEDE6] pb-3 text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
            <Sparkles className="w-4 h-4 text-[#C93B2B]" />
            <span>{isVi ? 'Cài Đặt Bản Tin (Newsletter)' : 'Newsletter Dispatch Settings'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi ? 'Tiêu Đề Bản Tin' : 'Newsletter Edition Headline'}
              </label>
              <input
                type="text"
                value={formData.newsletterHeadline}
                onChange={(e) => handleChange('newsletterHeadline', e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi ? 'Mô Tả Bản Tin' : 'Dispatch Description / Promise'}
              </label>
              <input
                type="text"
                value={formData.newsletterDescription}
                onChange={(e) => handleChange('newsletterDescription', e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#EDEDE6] pb-3 text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
            <Share2 className="w-4 h-4 text-[#C93B2B]" />
            <span>{isVi ? 'Liên Kết Mạng Xã Hội' : 'Syndication & Direct Networks'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-editorial-mono">
            <div>
              <label className="block uppercase text-[10px] text-[#8E8F96] mb-1">GitHub</label>
              <input
                type="text"
                value={formData.socialLinks.github}
                onChange={(e) => handleNestedChange('socialLinks', 'github', e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
              />
            </div>
            <div>
              <label className="block uppercase text-[10px] text-[#8E8F96] mb-1">X / Twitter</label>
              <input
                type="text"
                value={formData.socialLinks.twitter}
                onChange={(e) => handleNestedChange('socialLinks', 'twitter', e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
              />
            </div>
            <div>
              <label className="block uppercase text-[10px] text-[#8E8F96] mb-1">LinkedIn</label>
              <input
                type="text"
                value={formData.socialLinks.linkedin}
                onChange={(e) => handleNestedChange('socialLinks', 'linkedin', e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
              />
            </div>
            <div>
              <label className="block uppercase text-[10px] text-[#8E8F96] mb-1">Substack</label>
              <input
                type="text"
                value={formData.socialLinks.substack}
                onChange={(e) => handleNestedChange('socialLinks', 'substack', e.target.value)}
                className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#EDEDE6] pb-3 text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
            <SearchIcon className="w-4 h-4 text-[#C93B2B]" />
            <span>{isVi ? 'Tối Ưu Hóa Công Cụ Tìm Kiếm (SEO) & Open Graph' : 'Global Search Optimization & Open Graph'}</span>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Tiêu Đề Meta Mặc Định' : 'Global Meta Title'}
            </label>
            <input
              type="text"
              value={formData.seo.defaultTitle}
              onChange={(e) => handleNestedChange('seo', 'defaultTitle', e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Mô Tả Meta Mặc Định' : 'Global Meta Description'}
            </label>
            <textarea
              rows={2}
              value={formData.seo.defaultDescription}
              onChange={(e) => handleNestedChange('seo', 'defaultDescription', e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Ảnh Chia Sẻ Open Graph Mặc Định' : 'Default Open Graph Share Visual'}
            </label>
            <input
              type="text"
              value={formData.seo.ogImage}
              onChange={(e) => handleNestedChange('seo', 'ogImage', e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-mono text-[#111215] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end pb-12">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSaving
                ? isVi
                  ? 'Đang lưu...'
                  : 'Synchronizing...'
                : isVi
                ? 'Lưu Tất Cả Cài Đặt'
                : 'Save All Parameters'}
            </span>
          </button>
        </div>
      </form>

      <ConfirmDialog
        isOpen={resetDialogOpen}
        title={
          isVi
            ? 'Khôi Phục Toàn Bộ Dữ Liệu Mẫu'
            : 'Reset Entire Publication to Sample Data'
        }
        message={
          isVi
            ? 'Thao tác này sẽ đặt lại các cài đặt, bình luận và dữ liệu cục bộ về trạng thái mẫu ban đầu. Bạn có chắc chắn muốn tiếp tục?'
            : 'This will overwrite local articles, categories, and settings with fresh pristine sample data. Proceed only if you want to restore the initial state.'
        }
        confirmLabel={isVi ? 'Khôi Phục Tất Cả' : 'Reset Everything'}
        onConfirm={handleResetConfirm}
        onCancel={() => setResetDialogOpen(false)}
      />
    </div>
  );
};
