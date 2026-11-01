import React, { useState, useMemo } from 'react';
import { Upload, Search, Trash2, Eye, Copy, X } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import type { MediaItem } from '../../types/blog';

export const MediaLibraryPage: React.FC = () => {
  const { media, addMedia, uploadMediaFile, deleteMedia } = useBlog();
  const { showToast } = useToast();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const [newUrl, setNewUrl] = useState('');
  const [newName, setNewName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const filteredMedia = useMemo(() => {
    if (!searchQuery.trim()) return media;
    const q = searchQuery.toLowerCase().trim();
    return media.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.mimeType.toLowerCase().includes(q),
    );
  }, [media, searchQuery]);

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    showToast({
      type: 'success',
      title: isVi ? 'Đã Sao Chép Đường Dẫn Ảnh' : 'Image URL Copied',
      message: isVi
        ? 'Liên kết trực tiếp tới hình ảnh đã được lưu vào bộ nhớ tạm.'
        : 'Direct link to asset copied to clipboard.',
    });
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedFile) {
      setIsUploading(true);
      try {
        const uploaded = await uploadMediaFile(selectedFile, newName.trim());
        showToast({
          type: 'success',
          title: isVi ? 'Đã Tải Lên Cloudinary' : 'Uploaded to Cloudinary',
          message: isVi
            ? `"${uploaded.name}" đã được tải lên và thêm vào thư viện.`
            : `"${uploaded.name}" uploaded and added to media vault.`,
        });
        setSelectedFile(null);
        setNewUrl('');
        setNewName('');
        setUploadModalOpen(false);
      } catch (err) {
        showToast({
          type: 'error',
          title: isVi ? 'Tải Ảnh Thất Bại' : 'Cloudinary Upload Failed',
          message:
            err instanceof Error
              ? err.message
              : isVi
              ? 'Không thể tải tệp lên Cloudinary.'
              : 'Could not upload file to Cloudinary.',
        });
      } finally {
        setIsUploading(false);
      }
      return;
    }

    if (!newUrl.trim() || !newName.trim()) {
      showToast({
        type: 'error',
        title: isVi ? 'Thiếu Thông Tin' : 'Missing Details',
        message: isVi
          ? 'Vui lòng chọn tệp ảnh hoặc nhập cả tên tệp và đường dẫn URL.'
          : 'Provide an image file or both an asset name and URL.',
      });
      return;
    }

    addMedia({
      name: newName.trim(),
      url: newUrl.trim(),
      size: '1.9 MB',
      dimensions: '2048 × 1365',
      mimeType: 'image/jpeg',
    });

    showToast({
      type: 'success',
      title: isVi ? 'Đã Thêm Hình Ảnh' : 'Asset Ingested',
      message: isVi
        ? `"${newName.trim()}" đã được thêm vào thư viện ảnh.`
        : `"${newName.trim()}" added to media vault.`,
    });

    setNewUrl('');
    setNewName('');
    setUploadModalOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (deleteTargetId) {
      deleteMedia(deleteTargetId);
      showToast({
        type: 'info',
        title: isVi ? 'Đã Xóa Tệp Hình Ảnh' : 'Asset Purged',
        message: isVi
          ? 'Tệp hình ảnh đã được xóa khỏi thư viện.'
          : 'The media file was removed from the vault.',
      });
      setDeleteTargetId(null);
      if (selectedMedia?.id === deleteTargetId) {
        setSelectedMedia(null);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4DC] pb-5">
        <div>
          <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block">
            {isVi ? 'Kho Lưu Trữ Hình Ảnh' : 'Visual Asset Vault'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Thư Viện Hình Ảnh' : 'Media Library'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setUploadModalOpen(true)}
          className="px-4 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>{isVi ? 'Tải Ảnh Mới' : 'Ingest New Media'}</span>
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-3 max-w-sm relative">
        <Search className="w-4 h-4 text-[#8E8F96] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={isVi ? 'Tìm ảnh theo tên tệp...' : 'Search assets by filename...'}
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

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {filteredMedia.map((item) => (
          <div
            key={item.id}
            className="bg-[#FFFFFF] border border-[#E4E4DC] group hover:border-[#111215] transition-all flex flex-col justify-between overflow-hidden"
          >
            <div
              className="relative aspect-[4/3] bg-[#F4F4EE] overflow-hidden cursor-pointer"
              onClick={() => setSelectedMedia(item)}
            >
              <img
                src={item.url}
                alt={item.name}
                className="w-full h-full object-cover grayscale contrast-105 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-300"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedMedia(item);
                  }}
                  className="p-2 bg-[#111215]/80 hover:bg-[#111215] text-white"
                  title={isVi ? 'Xem chi tiết' : 'Inspect'}
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCopyUrl(item.url);
                  }}
                  className="p-2 bg-[#111215]/80 hover:bg-[#111215] text-white"
                  title={isVi ? 'Sao chép đường dẫn' : 'Copy direct link'}
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-3 border-t border-[#EDEDE6] space-y-1">
              <span className="font-bold text-xs font-editorial-mono text-[#111215] truncate block">
                {item.name}
              </span>
              <div className="flex items-center justify-between text-[10px] font-editorial-mono text-[#8E8F96]">
                <span>{item.dimensions}</span>
                <span>{item.size}</span>
              </div>
            </div>

            <div className="p-2 border-t border-[#EDEDE6] bg-[#FBFBF9] flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleCopyUrl(item.url)}
                className="text-[10px] font-editorial-sans uppercase tracking-wider text-[#585960] hover:text-[#111215] flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>{isVi ? 'Sao Chép URL' : 'Copy URL'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteTargetId(item.id)}
                className="text-[10px] text-[#8E8F96] hover:text-[#C93B2B] p-1 cursor-pointer"
                title={isVi ? 'Xóa ảnh' : 'Purge asset'}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {selectedMedia && (
        <div
          className="fixed inset-0 z-50 bg-[#111215]/80 flex items-center justify-center p-4 animate-in fade-in"
          role="dialog"
        >
          <div className="bg-[#FFFFFF] border border-[#E4E4DC] max-w-3xl w-full p-6 shadow-2xl relative space-y-4">
            <button
              onClick={() => setSelectedMedia(null)}
              className="absolute top-4 right-4 text-[#8E8F96] hover:text-[#111215] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold font-editorial-serif text-[#111215]">
              {isVi ? `Chi Tiết Ảnh: ${selectedMedia.name}` : `Asset Inspection: ${selectedMedia.name}`}
            </h3>

            <div className="max-h-96 overflow-hidden border border-[#E4E4DC] bg-[#FBFBF9]">
              <img
                src={selectedMedia.url}
                alt={selectedMedia.name}
                className="w-full h-full object-contain max-h-96 mx-auto"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-editorial-mono bg-[#F4F4EE] p-3 border border-[#E4E4DC]">
              <div>
                <span className="text-[#8E8F96] block text-[10px] uppercase">
                  {isVi ? 'Kích Thước' : 'Dimensions'}
                </span>
                <span className="font-bold text-[#111215]">
                  {selectedMedia.dimensions}
                </span>
              </div>
              <div>
                <span className="text-[#8E8F96] block text-[10px] uppercase">
                  {isVi ? 'Dung Lượng' : 'File Size'}
                </span>
                <span className="font-bold text-[#111215]">
                  {selectedMedia.size}
                </span>
              </div>
              <div>
                <span className="text-[#8E8F96] block text-[10px] uppercase">
                  {isVi ? 'Định Dạng' : 'MIME Type'}
                </span>
                <span className="font-bold text-[#111215]">
                  {selectedMedia.mimeType}
                </span>
              </div>
              <div>
                <span className="text-[#8E8F96] block text-[10px] uppercase">
                  {isVi ? 'Ngày Tải Lên' : 'Ingestion Date'}
                </span>
                <span className="font-bold text-[#111215]">
                  {new Date(selectedMedia.createdAt).toLocaleDateString(locale)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => handleCopyUrl(selectedMedia.url)}
                className="px-3.5 py-1.5 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{isVi ? 'Sao Chép Liên Kết' : 'Copy Direct Link'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeleteTargetId(selectedMedia.id);
                }}
                className="px-3.5 py-1.5 border border-[#F2C5C0] text-[#C93B2B] hover:bg-[#FDF2F0] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                {isVi ? 'Xóa Ảnh Này' : 'Purge Asset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {uploadModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111215]/80 flex items-center justify-center p-4 animate-in fade-in"
          role="dialog"
        >
          <div className="bg-[#FFFFFF] border border-[#E4E4DC] max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setUploadModalOpen(false)}
              className="absolute top-4 right-4 text-[#8E8F96] hover:text-[#111215] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-bold font-editorial-serif text-[#111215] mb-4">
              {isVi ? 'Tải Hình Ảnh Mới' : 'Ingest Visual Asset'}
            </h3>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                  {isVi ? 'Tải Tệp Lên Cloudinary' : 'Upload File to Cloudinary'}
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setSelectedFile(f);
                    if (f && !newName) {
                      setNewName(f.name);
                    }
                  }}
                  className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs font-editorial-mono text-[#111215]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                  {isVi ? 'Tên Tệp / Định Danh' : 'Filename / Identifier'}
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. typography-specimen-lead-weights.jpg"
                  className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs font-editorial-mono text-[#111215] focus:outline-none"
                />
              </div>

              {!selectedFile && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#111215] mb-1">
                    {isVi ? 'Hoặc Đường Dẫn URL Trực Tiếp' : 'Or Public Resource URL'}
                  </label>
                  <input
                    type="url"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs font-editorial-mono text-[#111215] focus:outline-none"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-[#EDEDE6] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="px-4 py-2 border border-[#E4E4DC] text-xs font-semibold uppercase tracking-wider text-[#585960] hover:bg-[#F4F4EE] cursor-pointer"
                >
                  {isVi ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-4 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isUploading
                    ? isVi
                      ? 'Đang tải lên...'
                      : 'Uploading...'
                    : isVi
                    ? 'Xác Nhận Thêm'
                    : 'Confirm Ingestion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        title={isVi ? 'Xóa Hình Ảnh Khỏi Thư Viện' : 'Purge Media Asset'}
        message={
          isVi
            ? 'Bạn có chắc chắn muốn xóa tệp ảnh này khỏi thư viện? Các bài viết đang nhúng liên kết ảnh này có thể bị mất hình minh họa.'
            : 'Are you certain you wish to purge this media asset from the vault? Any live dispatches embedding this URL may show broken visuals.'
        }
        confirmLabel={isVi ? 'Xóa Ảnh' : 'Purge Asset'}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
