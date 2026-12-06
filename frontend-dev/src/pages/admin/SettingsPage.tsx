import React, { useState, useEffect, useRef } from 'react';
import {
  Save,
  RotateCcw,
  Globe,
  User,
  Share2,
  Search as SearchIcon,
  Sparkles,
  FileText,
  Plus,
  Trash2,
  Upload,
  BookOpen,
  Terminal,
  Compass,
} from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { SecurityPanel } from '../../components/admin/SecurityPanel';
import type {
  BlogSettings,
  AboutProfile,
  AboutConviction,
  AboutSkillGroup,
  AboutBookItem,
} from '../../types/blog';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetToSampleData, uploadMediaFile, adminProfile, updateAdminCredentials } =
    useBlog();
  const { showToast } = useToast();
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const [secEmail, setSecEmail] = useState('');
  const [secCurrentPassword, setSecCurrentPassword] = useState('');
  const [secNewPassword, setSecNewPassword] = useState('');
  const [secConfirmPassword, setSecConfirmPassword] = useState('');
  const [isSavingSecurity, setIsSavingSecurity] = useState(false);

  const handleSecuritySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextEmail = secEmail.trim();
    const emailChanged = nextEmail !== '' && nextEmail !== adminProfile?.email;
    if (!emailChanged && !secNewPassword) {
      showToast({
        type: 'error',
        title: isVi ? 'Chưa Có Thay Đổi' : 'Nothing To Update',
        message: isVi
          ? 'Hãy nhập email mới hoặc mật khẩu mới.'
          : 'Provide a new email or a new password.',
      });
      return;
    }
    if (secNewPassword && secNewPassword !== secConfirmPassword) {
      showToast({
        type: 'error',
        title: isVi ? 'Mật Khẩu Không Khớp' : 'Passwords Do Not Match',
        message: isVi
          ? 'Mật khẩu mới và phần xác nhận không giống nhau.'
          : 'New password and confirmation differ.',
      });
      return;
    }
    setIsSavingSecurity(true);
    try {
      await updateAdminCredentials({
        currentPassword: secCurrentPassword,
        email: emailChanged ? nextEmail : undefined,
        newPassword: secNewPassword || undefined,
      });
      setSecEmail('');
      setSecCurrentPassword('');
      setSecNewPassword('');
      setSecConfirmPassword('');
      showToast({
        type: 'success',
        title: isVi ? 'Đã Cập Nhật Tài Khoản' : 'Credentials Updated',
        message: isVi
          ? 'Thông tin đăng nhập Admin đã được thay đổi.'
          : 'Admin login credentials were updated.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Cập Nhật Thất Bại' : 'Update Failed',
        message: err instanceof Error ? err.message : 'Error',
      });
    } finally {
      setIsSavingSecurity(false);
    }
  };

  const [formData, setFormData] = useState<BlogSettings>(settings);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleChange = (field: keyof BlogSettings, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (
    group: 'socialLinks' | 'seo',
    field: string,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [group]: {
        ...prev[group],
        [field]: value,
      },
    }));
  };

  const handleAboutChange = <K extends keyof AboutProfile>(
    field: K,
    value: AboutProfile[K],
  ) => {
    setFormData((prev) => ({
      ...prev,
      about: {
        ...prev.about,
        [field]: value,
      },
    }));
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingAvatar(true);
    try {
      const mediaItem = await uploadMediaFile(file, 'Author Avatar');
      handleChange('authorAvatar', mediaItem.url);
      showToast({
        type: 'success',
        title: isVi ? 'Tải Ảnh Thành Công' : 'Portrait Uploaded',
        message: isVi
          ? 'Ảnh chân dung tác giả đã được tải lên.'
          : 'Author portrait image uploaded successfully.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Lỗi Tải Ảnh' : 'Upload Failed',
        message:
          err instanceof Error
            ? err.message
            : isVi
            ? 'Không thể tải ảnh lên.'
            : 'Could not upload image.',
      });
    } finally {
      setIsUploadingAvatar(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = '';
      }
    }
  };

  // --- Convictions handlers ---
  const handleConvictionChange = (
    index: number,
    field: keyof AboutConviction,
    value: string,
  ) => {
    const updated = formData.about.convictions.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item,
    );
    handleAboutChange('convictions', updated);
  };

  const handleAddConviction = () => {
    handleAboutChange('convictions', [
      ...formData.about.convictions,
      {
        title: isVi ? 'Nguyên tắc mới' : 'New conviction',
        description: isVi
          ? 'Mô tả chi tiết nguyên tắc cốt lõi...'
          : 'Description of the guiding conviction...',
      },
    ]);
  };

  const handleRemoveConviction = (index: number) => {
    handleAboutChange(
      'convictions',
      formData.about.convictions.filter((_, idx) => idx !== index),
    );
  };

  // --- Skills handlers ---
  const handleSkillCategoryChange = (index: number, category: string) => {
    const updated = formData.about.skills.map((group, idx) =>
      idx === index ? { ...group, category } : group,
    );
    handleAboutChange('skills', updated);
  };

  const handleSkillItemsChange = (index: number, rawText: string) => {
    const items = rawText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const updated: AboutSkillGroup[] = formData.about.skills.map((group, idx) =>
      idx === index ? { ...group, items } : group,
    );
    handleAboutChange('skills', updated);
  };

  const handleAddSkillGroup = () => {
    handleAboutChange('skills', [
      ...formData.about.skills,
      {
        category: isVi ? 'Nhóm Kỹ Năng Mới' : 'New Skill Category',
        items: [isVi ? 'Kỹ năng 1' : 'Skill 1'],
      },
    ]);
  };

  const handleRemoveSkillGroup = (index: number) => {
    handleAboutChange(
      'skills',
      formData.about.skills.filter((_, idx) => idx !== index),
    );
  };

  // --- Reading List handlers ---
  const handleBookChange = (
    index: number,
    field: keyof AboutBookItem,
    value: string,
  ) => {
    const updated = formData.about.readingList.map((book, idx) =>
      idx === index ? { ...book, [field]: value } : book,
    );
    handleAboutChange('readingList', updated);
  };

  const handleAddBook = () => {
    handleAboutChange('readingList', [
      ...formData.about.readingList,
      {
        title: isVi ? 'Tên Tác Phẩm' : 'Book Title',
        author: isVi ? 'Tác Giả' : 'Author',
        year: '2024',
        note: isVi
          ? 'Ghi chú hoặc nhận xét về cuốn sách...'
          : 'Notes on this foundational work...',
      },
    ]);
  };

  const handleRemoveBook = (index: number) => {
    handleAboutChange(
      'readingList',
      formData.about.readingList.filter((_, idx) => idx !== index),
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      await updateSettings(formData);
      showToast({
        type: 'success',
        title: isVi ? 'Đã Lưu Cài Đặt & Giới Thiệu' : 'Settings Synchronized',
        message: isVi
          ? 'Thông số tạp chí và nội dung trang Giới thiệu (About) đã được lưu lên hệ thống.'
          : 'Publication parameters and About page content saved to the backend.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Lỗi Lưu Cài Đặt' : 'Save Failed',
        message:
          err instanceof Error
            ? err.message
            : isVi
            ? 'Không thể lưu cài đặt.'
            : 'Failed to save settings.',
      });
    } finally {
      setIsSaving(false);
    }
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
            {isVi ? 'Cấu Hình Hệ Thống & Hồ Sơ' : 'System Configuration & Profile'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Thông Số Tạp Chí & Trang Giới Thiệu (About)' : 'Journal Parameters & About Page'}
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
        {/* 1. Brand & Masthead */}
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
              {isVi ? 'Mô Tả Chi Tiết & Tuyên Ngôn Tạp Chí (Trang Chủ)' : 'Full Journal Manifesto & Scope (Home Hero)'}
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2.5 text-xs font-editorial-serif text-[#111215] focus:outline-none resize-none leading-relaxed"
            />
          </div>
        </div>

        {/* 2. Author Profile */}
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
                {isVi ? 'Chức Danh / Chuyên Môn' : 'Editorial Title / Specialty'}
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
              {isVi ? 'Ảnh Chân Dung Tác Giả (URL hoặc Tải Lên)' : 'Author Portrait Image (URL or Upload)'}
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <img
                src={formData.authorAvatar}
                alt="Avatar"
                className="w-12 h-12 object-cover grayscale border border-[#E4E4DC] shrink-0"
              />
              <input
                type="text"
                value={formData.authorAvatar}
                onChange={(e) => handleChange('authorAvatar', e.target.value)}
                className="flex-1 bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-mono text-[#111215] focus:outline-none"
              />
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="px-3 py-2 border border-[#111215] bg-[#FFFFFF] hover:bg-[#111215] text-[#111215] hover:text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {isUploadingAvatar
                    ? isVi
                      ? 'Đang tải...'
                      : 'Uploading...'
                    : isVi
                    ? 'Tải Ảnh Lên'
                    : 'Upload'}
                </span>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Tiểu Sử Tóm Tắt (Hiển Thị Ở Trang Chủ & Cuối Bài Viết)' : 'Author Biography (Short Summary)'}
            </label>
            <textarea
              rows={3}
              value={formData.authorBio}
              onChange={(e) => handleChange('authorBio', e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2.5 text-xs font-editorial-serif text-[#111215] focus:outline-none resize-none leading-relaxed"
            />
          </div>
        </div>

        {/* 3. About Page Full Content Editor */}
        <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-[#EDEDE6] pb-3">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
              <FileText className="w-4 h-4 text-[#C93B2B]" />
              <span>
                {isVi
                  ? 'Nội Dung Trang Giới Thiệu Chi Tiết (About Page)'
                  : 'Detailed About Page Monograph Content'}
              </span>
            </div>
            <span className="text-[10px] font-editorial-mono uppercase tracking-wider text-[#8E8F96]">
              /about
            </span>
          </div>

          {/* Subtitle under About heading */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi
                ? 'Câu Giới Thiệu Phụ (Dưới Tiêu Đề Trang About)'
                : 'About Page Header Subtitle'}
            </label>
            <input
              type="text"
              value={formData.about?.subtitle ?? ''}
              onChange={(e) => handleAboutChange('subtitle', e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-serif text-[#111215] focus:outline-none"
            />
          </div>

          {/* Philosophy Section */}
          <div className="p-4 bg-[#FBFBF9] border border-[#E4E4DC] space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#C93B2B] font-editorial-mono">
              {isVi ? 'Phần 1 — Triết Lý & Sứ Mệnh' : 'Section 1 — Philosophy & Manifesto'}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi ? 'Tiêu Đề Phần Triết Lý' : 'Philosophy Section Heading'}
              </label>
              <input
                type="text"
                value={formData.about?.philosophyTitle ?? ''}
                onChange={(e) =>
                  handleAboutChange('philosophyTitle', e.target.value)
                }
                className="w-full bg-[#FFFFFF] border border-[#E4E4DC] p-2 text-xs font-editorial-serif text-[#111215] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi
                  ? 'Nội Dung Triết Lý (Cách đoạn bằng 1 dòng trống)'
                  : 'Philosophy Paragraphs (Separate paragraphs with a blank line)'}
              </label>
              <textarea
                rows={5}
                value={formData.about?.philosophyContent ?? ''}
                onChange={(e) =>
                  handleAboutChange('philosophyContent', e.target.value)
                }
                className="w-full bg-[#FFFFFF] border border-[#E4E4DC] p-2.5 text-xs font-editorial-serif text-[#111215] focus:outline-none leading-relaxed"
              />
            </div>
          </div>

          {/* Background & Trajectory Section */}
          <div className="p-4 bg-[#FBFBF9] border border-[#E4E4DC] space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#C93B2B] font-editorial-mono">
              {isVi
                ? 'Phần 2 — Hành Trình & Nền Tảng Chuyên Môn'
                : 'Section 2 — Background & Trajectory'}
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi ? 'Tiêu Đề Phần Hành Trình' : 'Background Section Heading'}
              </label>
              <input
                type="text"
                value={formData.about?.backgroundTitle ?? ''}
                onChange={(e) =>
                  handleAboutChange('backgroundTitle', e.target.value)
                }
                className="w-full bg-[#FFFFFF] border border-[#E4E4DC] p-2 text-xs font-editorial-serif text-[#111215] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi
                  ? 'Nội Dung Hành Trình & Kinh Nghiệm (Cách đoạn bằng 1 dòng trống)'
                  : 'Background Paragraphs (Separate paragraphs with a blank line)'}
              </label>
              <textarea
                rows={5}
                value={formData.about?.backgroundContent ?? ''}
                onChange={(e) =>
                  handleAboutChange('backgroundContent', e.target.value)
                }
                className="w-full bg-[#FFFFFF] border border-[#E4E4DC] p-2.5 text-xs font-editorial-serif text-[#111215] focus:outline-none leading-relaxed"
              />
            </div>
          </div>

          {/* Guiding Convictions Section */}
          <div className="p-4 bg-[#FBFBF9] border border-[#E4E4DC] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C93B2B] font-editorial-mono">
                <Compass className="w-3.5 h-3.5" />
                <span>
                  {isVi
                    ? 'Phần 3 — Nguyên Tắc Cốt Lõi'
                    : 'Section 3 — Guiding Convictions'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddConviction}
                className="px-2.5 py-1 bg-[#111215] hover:bg-[#C93B2B] text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{isVi ? 'Thêm Nguyên Tắc' : 'Add Principle'}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                {isVi ? 'Tiêu Đề Phần Nguyên Tắc' : 'Convictions Section Heading'}
              </label>
              <input
                type="text"
                value={formData.about?.convictionsTitle ?? ''}
                onChange={(e) =>
                  handleAboutChange('convictionsTitle', e.target.value)
                }
                className="w-full bg-[#FFFFFF] border border-[#E4E4DC] p-2 text-xs font-editorial-serif text-[#111215] focus:outline-none"
              />
            </div>

            <div className="space-y-3">
              {(formData.about?.convictions ?? []).map((conv, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-[#FFFFFF] border border-[#E4E4DC] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-editorial-mono text-[#C93B2B]">
                      #{String(idx + 1).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveConviction(idx)}
                      className="text-[#8E8F96] hover:text-[#C93B2B] p-1 cursor-pointer"
                      title={isVi ? 'Xóa nguyên tắc này' : 'Remove principle'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder={isVi ? 'Tiêu đề nguyên tắc' : 'Principle title'}
                    value={conv.title}
                    onChange={(e) =>
                      handleConvictionChange(idx, 'title', e.target.value)
                    }
                    className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-bold text-[#111215] focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    placeholder={
                      isVi ? 'Nội dung giải thích...' : 'Principle description...'
                    }
                    value={conv.description}
                    onChange={(e) =>
                      handleConvictionChange(idx, 'description', e.target.value)
                    }
                    className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-serif text-[#111215] focus:outline-none resize-none"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Technical Competencies & Skills Section */}
          <div className="p-4 bg-[#FBFBF9] border border-[#E4E4DC] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C93B2B] font-editorial-mono">
                <Terminal className="w-3.5 h-3.5" />
                <span>
                  {isVi
                    ? 'Phần 4 — Năng Lực Kỹ Thuật & Công Cụ'
                    : 'Section 4 — Technical Competencies & Instruments'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddSkillGroup}
                className="px-2.5 py-1 bg-[#111215] hover:bg-[#C93B2B] text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{isVi ? 'Thêm Nhóm Kỹ Năng' : 'Add Skill Group'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(formData.about?.skills ?? []).map((group, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-[#FFFFFF] border border-[#E4E4DC] space-y-2 flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={group.category}
                      onChange={(e) =>
                        handleSkillCategoryChange(idx, e.target.value)
                      }
                      placeholder={isVi ? 'Tên nhóm kỹ năng' : 'Category name'}
                      className="flex-1 bg-[#FBFBF9] border border-[#E4E4DC] p-1.5 text-xs font-bold text-[#111215] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSkillGroup(idx)}
                      className="text-[#8E8F96] hover:text-[#C93B2B] p-1 cursor-pointer shrink-0"
                      title={isVi ? 'Xóa nhóm kỹ năng' : 'Remove skill group'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <label className="block text-[10px] font-editorial-mono uppercase text-[#8E8F96]">
                    {isVi
                      ? 'Danh sách kỹ năng (Mỗi dòng 1 mục)'
                      : 'Skills list (One item per line)'}
                  </label>
                  <textarea
                    rows={5}
                    value={group.items.join('\n')}
                    onChange={(e) =>
                      handleSkillItemsChange(idx, e.target.value)
                    }
                    className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-mono text-[#111215] focus:outline-none leading-relaxed"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Reading List / Foundational Bibliography Section */}
          <div className="p-4 bg-[#FBFBF9] border border-[#E4E4DC] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C93B2B] font-editorial-mono">
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {isVi
                    ? 'Phần 5 — Tài Liệu Tham Khảo Nền Tảng (Sách)'
                    : 'Section 5 — Foundational Bibliography'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddBook}
                className="px-2.5 py-1 bg-[#111215] hover:bg-[#C93B2B] text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{isVi ? 'Thêm Sách' : 'Add Book'}</span>
              </button>
            </div>

            <div className="space-y-3">
              {(formData.about?.readingList ?? []).map((book, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-[#FFFFFF] border border-[#E4E4DC] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-editorial-mono text-[#8E8F96] uppercase">
                      {isVi ? `Tài liệu #${idx + 1}` : `Entry #${idx + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBook(idx)}
                      className="text-[#8E8F96] hover:text-[#C93B2B] p-1 cursor-pointer"
                      title={isVi ? 'Xóa tài liệu này' : 'Remove book'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-6">
                      <input
                        type="text"
                        placeholder={isVi ? 'Tên sách / tài liệu' : 'Book title'}
                        value={book.title}
                        onChange={(e) =>
                          handleBookChange(idx, 'title', e.target.value)
                        }
                        className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-bold font-editorial-serif text-[#111215] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        placeholder={isVi ? 'Tác giả' : 'Author'}
                        value={book.author}
                        onChange={(e) =>
                          handleBookChange(idx, 'author', e.target.value)
                        }
                        className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-mono text-[#111215] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder={isVi ? 'Năm' : 'Year'}
                        value={book.year}
                        onChange={(e) =>
                          handleBookChange(idx, 'year', e.target.value)
                        }
                        className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-mono text-[#111215] focus:outline-none"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    placeholder={
                      isVi ? 'Ghi chú / nhận xét...' : 'Editorial note...'
                    }
                    value={book.note}
                    onChange={(e) =>
                      handleBookChange(idx, 'note', e.target.value)
                    }
                    className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs font-editorial-serif text-[#111215] focus:outline-none resize-none"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Newsletter Settings */}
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

        {/* 5. Social Links */}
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

        {/* 6. SEO */}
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
                ? 'Lưu Tất Cả Cài Đặt & Giới Thiệu'
                : 'Save All Parameters & About'}
            </span>
          </button>
        </div>
      </form>

      {/* Admin Security: change email / password */}
      <form
        onSubmit={handleSecuritySubmit}
        className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-4 mb-12"
      >
        <div className="flex items-center gap-2 border-b border-[#EDEDE6] pb-3 text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
          <User className="w-4 h-4 text-[#C93B2B]" />
          <span>{isVi ? 'Bảo Mật Tài Khoản Admin' : 'Admin Account Security'}</span>
        </div>
        <p className="text-xs font-editorial-mono text-[#8E8F96]">
          {isVi ? 'Email hiện tại' : 'Current email'}: {adminProfile?.email ?? '—'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Email Mới (tuỳ chọn)' : 'New Email (optional)'}
            </label>
            <input
              type="email"
              value={secEmail}
              onChange={(e) => setSecEmail(e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Mật Khẩu Hiện Tại *' : 'Current Password *'}
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={secCurrentPassword}
              onChange={(e) => setSecCurrentPassword(e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Mật Khẩu Mới (tối thiểu 6 ký tự)' : 'New Password (min 6 chars)'}
            </label>
            <input
              type="password"
              minLength={6}
              autoComplete="new-password"
              value={secNewPassword}
              onChange={(e) => setSecNewPassword(e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
              {isVi ? 'Xác Nhận Mật Khẩu Mới' : 'Confirm New Password'}
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={secConfirmPassword}
              onChange={(e) => setSecConfirmPassword(e.target.value)}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-2 text-xs text-[#111215] focus:outline-none"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSavingSecurity}
            className="px-5 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {isSavingSecurity
              ? isVi ? 'Đang cập nhật...' : 'Updating...'
              : isVi ? 'Cập Nhật Tài Khoản' : 'Update Credentials'}
          </button>
        </div>
      </form>

      <SecurityPanel />

      <ConfirmDialog
        isOpen={resetDialogOpen}
        title={
          isVi
            ? 'Khôi Phục Toàn Bộ Dữ Liệu Mẫu'
            : 'Reset Entire Publication to Sample Data'
        }
        message={
          isVi
            ? 'Thao tác này sẽ đặt lại các cài đặt, nội dung giới thiệu, bình luận và dữ liệu cục bộ về trạng thái mẫu ban đầu. Bạn có chắc chắn muốn tiếp tục?'
            : 'This will overwrite local articles, categories, and settings with fresh pristine sample data. Proceed only if you want to restore the initial state.'
        }
        confirmLabel={isVi ? 'Khôi Phục Tất Cả' : 'Reset Everything'}
        onConfirm={handleResetConfirm}
        onCancel={() => setResetDialogOpen(false)}
      />
    </div>
  );
};
