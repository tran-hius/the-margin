import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, History, ArrowUpRight } from 'lucide-react';
import { readerStorage, useReaderStorage } from '../../lib/readerStorage';
import { useLanguage } from '../../context/LanguageContext';
import { SeoHead } from '../../components/common/SeoHead';

export const ReadingListPage: React.FC = () => {
  const { bookmarks, history } = useReaderStorage();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(locale, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <SeoHead
        title={isVi ? 'Danh Sách Đọc Sau' : 'Reading List'}
        description={
          isVi
            ? 'Các bài viết bạn đã đánh dấu lưu đọc sau và lịch sử đọc gần đây.'
            : 'Your saved articles and recently read dispatches on this device.'
        }
        canonicalPath="/reading-list"
      />

      <header className="border-b-2 border-[#111215] pb-6 mb-10">
        <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block mb-2">
          {isVi ? 'Thư Viện Cá Nhân' : 'Personal Shelf'}
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] tracking-tight">
          {isVi ? 'Danh Sách Đọc' : 'Reading List'}
        </h1>
        <p className="mt-2 text-sm sm:text-base font-editorial-serif text-[#585960]">
          {isVi
            ? 'Lưu trữ trực tiếp trên trình duyệt của bạn, không cần đăng nhập.'
            : 'Stored locally in your browser — no account required.'}
        </p>
      </header>

      <section className="mb-14">
        <div className="flex items-center justify-between pb-3 mb-6 border-b border-[#E4E4DC]">
          <h2 className="text-lg font-bold font-editorial-serif text-[#111215] flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-[#C93B2B]" />
            <span>
              {isVi ? 'Bài Viết Đã Lưu' : 'Saved Articles'} ({bookmarks.length})
            </span>
          </h2>
        </div>

        {bookmarks.length === 0 ? (
          <div className="p-10 text-center border border-dashed border-[#E4E4DC] bg-[#FFFFFF] space-y-3">
            <p className="text-sm font-editorial-serif text-[#585960]">
              {isVi
                ? 'Bạn chưa lưu bài viết nào. Bấm nút "Lưu Đọc Sau" trong bất kỳ bài viết nào để thêm vào đây.'
                : 'No saved articles yet. Click "Save to List" on any essay to keep it here.'}
            </p>
            <Link
              to="/blog"
              className="inline-block px-4 py-2 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] text-xs font-semibold uppercase tracking-wider"
            >
              {isVi ? 'Khám phá bài viết' : 'Explore essays'}
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4DC] border border-[#E4E4DC] bg-[#FFFFFF]">
            {bookmarks.map((item) => (
              <div
                key={item.slug}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <span className="text-[10px] font-editorial-mono uppercase text-[#8E8F96]">
                    {isVi ? 'Đã lưu' : 'Saved'} · {formatDate(item.savedAt)}
                  </span>
                  <Link
                    to={`/blog/${item.slug}`}
                    className="block text-lg font-bold font-editorial-serif text-[#111215] hover:text-[#C93B2B] transition-colors"
                  >
                    {item.title}
                  </Link>
                  {item.excerpt && (
                    <p className="text-xs font-editorial-serif text-[#585960] line-clamp-2">
                      {item.excerpt}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to={`/blog/${item.slug}`}
                    className="px-3 py-1.5 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1"
                  >
                    <span>{isVi ? 'Đọc' : 'Read'}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => readerStorage.removeBookmark(item.slug)}
                    className="p-1.5 border border-[#E4E4DC] text-[#8E8F96] hover:text-[#C93B2B] hover:border-[#C93B2B] transition-colors cursor-pointer"
                    aria-label="Remove bookmark"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between pb-3 mb-6 border-b border-[#E4E4DC]">
          <h2 className="text-lg font-bold font-editorial-serif text-[#111215] flex items-center gap-2">
            <History className="w-4 h-4 text-[#C93B2B]" />
            <span>
              {isVi ? 'Lịch Sử Đọc Gần Đây' : 'Recently Read'} ({history.length})
            </span>
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => readerStorage.clearHistory()}
              className="text-xs font-editorial-mono text-[#8E8F96] hover:text-[#C93B2B] cursor-pointer"
            >
              {isVi ? 'Xóa lịch sử' : 'Clear history'}
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-sm font-editorial-serif text-[#8E8F96] italic">
            {isVi
              ? 'Lịch sử các bài bạn đã mở sẽ hiển thị ở đây.'
              : 'Articles you read will be recorded here.'}
          </p>
        ) : (
          <ul className="divide-y divide-[#EDEDE6]">
            {history.slice(0, 15).map((entry) => (
              <li
                key={entry.slug}
                className="py-3 flex items-center justify-between gap-4"
              >
                <Link
                  to={`/blog/${entry.slug}`}
                  className="text-sm font-editorial-serif font-semibold text-[#111215] hover:text-[#C93B2B] transition-colors truncate"
                >
                  {entry.title}
                </Link>
                <span className="text-[11px] font-editorial-mono text-[#8E8F96] shrink-0">
                  {formatDate(entry.readAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
