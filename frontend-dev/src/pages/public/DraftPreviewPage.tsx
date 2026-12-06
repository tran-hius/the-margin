import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Eye, ArrowLeft, AlertTriangle } from 'lucide-react';
import { ArticleContent } from '../../components/common/ArticleContent';
import { studioApi, type DraftPreviewPost } from '../../services/studioApi';
import { useLanguage } from '../../context/LanguageContext';

export const DraftPreviewPage: React.FC = () => {
  const { token = '' } = useParams<{ token: string }>();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';

  const [post, setPost] = useState<DraftPreviewPost | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    studioApi
      .getPostByPreviewToken(token)
      .then((data) => {
        if (active) setPost(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Preview link is invalid or expired',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center text-xs font-editorial-mono uppercase tracking-widest text-[#8E8F96]">
        {isVi ? 'Đang tải bản xem trước...' : 'Loading draft preview...'}
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <AlertTriangle className="w-8 h-8 text-[#C93B2B] mx-auto" />
        <h1 className="text-2xl font-bold font-editorial-serif text-[#111215]">
          {isVi ? 'Liên kết xem trước không hợp lệ' : 'Preview Link Unavailable'}
        </h1>
        <p className="text-sm font-editorial-serif text-[#585960]">
          {error ||
            (isVi
              ? 'Liên kết này đã hết hạn hoặc bài viết không tồn tại.'
              : 'This draft preview token has expired or no longer exists.')}
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] text-xs font-semibold uppercase tracking-wider"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isVi ? 'Về Trang Chủ' : 'Return Home'}</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8 p-4 bg-[#FDF2F0] border border-[#C93B2B]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#C93B2B] font-editorial-mono font-bold uppercase tracking-wider">
          <Eye className="w-4 h-4" />
          <span>
            {isVi ? 'Chế Độ Xem Trước Bản Nháp' : 'Shareable Draft Preview'} ·{' '}
            {post.status}
          </span>
        </div>
        <span className="text-[#585960] font-editorial-mono">
          {isVi ? 'Cập nhật:' : 'Updated:'}{' '}
          {new Date(post.updatedAt).toLocaleDateString(locale, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </span>
      </div>

      <header className="border-b border-[#E4E4DC] pb-8 mb-8">
        <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] tracking-tight leading-tight">
          {post.title}
        </h1>
        {post.excerpt && (
          <p className="mt-4 text-lg sm:text-2xl font-editorial-serif italic text-[#585960] leading-relaxed">
            {post.excerpt}
          </p>
        )}
      </header>

      {post.coverImage && (
        <figure className="mb-10 border border-[#E4E4DC] overflow-hidden bg-[#FFFFFF]">
          <img
            src={post.coverImage}
            alt={post.title}
            className="w-full max-h-[520px] object-cover"
          />
        </figure>
      )}

      <ArticleContent content={post.content} enableDropCap={true} />
    </div>
  );
};
