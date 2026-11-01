import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon, X, ArrowRight, CornerDownRight } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';

export const SearchPage: React.FC = () => {
  const { posts, categories } = useBlog();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    setSearchParams(params, { replace: true });
  }, [query, setSearchParams]);

  const publishedPosts = useMemo(() => {
    return posts.filter((p) => p.status === 'published');
  }, [posts]);

  const results = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    let filtered = publishedPosts.filter((p) => {
      const matchTitle = p.title.toLowerCase().includes(q);
      const matchSubtitle = p.subtitle.toLowerCase().includes(q);
      const matchContent = p.content.toLowerCase().includes(q);
      const matchTags = p.tags.some((t) => t.toLowerCase().includes(q));
      return matchTitle || matchSubtitle || matchContent || matchTags;
    });

    if (selectedCategory !== 'all') {
      filtered = filtered.filter((p) => p.categoryId === selectedCategory);
    }

    return filtered;
  }, [query, publishedPosts, selectedCategory]);

  const getCategoryName = (catId: string) => {
    return categories.find((c) => c.id === catId)?.name || (isVi ? 'Chung' : 'General');
  };

  const formatDate = (isoStr: string) => {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    return d.toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const suggestions = isVi
    ? ['Thiết Kế Thụy Sĩ', 'Nghệ Thuật Chữ', 'Kiến Trúc', 'Máy Trạng Thái', 'Sự Tối Giản', 'TypeScript']
    : ['Swiss Design', 'Typography', 'Architecture', 'State Machines', 'Simplicity', 'TypeScript'];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16">
      <div className="border-b border-[#111215] pb-6 mb-8 text-center sm:text-left">
        <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block mb-2">
          {isVi ? 'Kho Dữ Liệu Tìm Kiếm' : 'Search Corpus'}
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold font-editorial-serif text-[#111215]">
          {isVi ? 'Tra Cứu Kho Lưu Trữ' : 'Query the Archive'}
        </h1>
        <p className="mt-2 text-sm font-editorial-serif text-[#585960]">
          {isVi
            ? 'Tìm kiếm toàn văn tức thì trên toàn bộ các bài tiểu luận, ghi chép kỹ thuật và chuyên luận đã xuất bản.'
            : 'Instant full-text discovery across all published essays, notes, and technical monographs.'}
        </p>
      </div>

      <div className="relative mb-6">
        <SearchIcon className="w-5 h-5 text-[#8E8F96] absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            isVi
              ? 'Nhập từ khóa, chủ đề, khái niệm hoặc tên tác giả...'
              : 'Search by keyword, concept, or author...'
          }
          className="w-full bg-[#FFFFFF] border-2 border-[#111215] pl-12 pr-10 py-3.5 text-base sm:text-lg font-editorial-sans text-[#111215] placeholder-[#8E8F96] focus:outline-none focus:ring-0 shadow-sm"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8E8F96] hover:text-[#111215] p-1 cursor-pointer"
            aria-label="Clear query"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="mb-10 flex flex-wrap items-center gap-2 text-xs font-editorial-sans">
        <span className="text-[#8E8F96] text-[11px] font-editorial-mono uppercase mr-1">
          {isVi ? 'Gợi ý:' : 'Suggestions:'}
        </span>
        {suggestions.map((sug) => (
          <button
            key={sug}
            onClick={() => setQuery(sug)}
            className="px-2.5 py-1 bg-[#FFFFFF] hover:bg-[#111215] hover:text-[#FBFBF9] border border-[#E4E4DC] text-[#585960] transition-colors cursor-pointer text-xs"
          >
            {sug}
          </button>
        ))}
      </div>

      {query.trim() && (
        <div className="flex items-center justify-between border-b border-[#E4E4DC] pb-3 mb-6 text-xs font-editorial-sans">
          <span className="text-[#111215] font-semibold">
            {isVi
              ? `Tìm thấy ${results.length} kết quả cho "${query}"`
              : `${results.length} ${results.length === 1 ? 'match' : 'matches'} discovered for "${query}"`}
          </span>

          {results.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[#8E8F96] text-[10px] uppercase">
                {isVi ? 'Lọc:' : 'Filter:'}
              </span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-[#FFFFFF] border border-[#E4E4DC] px-2 py-1 text-xs text-[#111215] focus:outline-none"
              >
                <option value="all">{isVi ? 'Tất Cả Chủ Đề' : 'All Topics'}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {query.trim() ? (
        results.length > 0 ? (
          <div className="divide-y divide-[#E4E4DC]">
            {results.map((post) => (
              <article key={post.id} className="py-6 group">
                <div className="flex items-center gap-2.5 text-xs font-editorial-mono text-[#8E8F96] mb-2">
                  <span className="px-1.5 py-0.5 bg-[#F4F4EE] text-[#111215] font-semibold uppercase text-[10px]">
                    {getCategoryName(post.categoryId)}
                  </span>
                  <span>{formatDate(post.publishedAt)}</span>
                  <span>·</span>
                  <span>{post.readingTime}</span>
                </div>

                <Link to={`/blog/${post.slug}`}>
                  <h3 className="text-xl sm:text-2xl font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug">
                    {post.title}
                  </h3>
                </Link>

                <p className="mt-2 text-sm sm:text-base font-editorial-serif text-[#585960] leading-relaxed line-clamp-2">
                  {post.subtitle}
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex gap-2">
                    {post.tags.map((t) => (
                      <span key={t} className="text-[11px] font-editorial-mono text-[#8E8F96]">
                        #{t}
                      </span>
                    ))}
                  </div>

                  <Link
                    to={`/blog/${post.slug}`}
                    className="text-xs font-semibold uppercase tracking-wider text-[#111215] group-hover:text-[#C93B2B] inline-flex items-center gap-1"
                  >
                    <span>{isVi ? 'Đọc Bài Viết' : 'Read Dispatch'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center bg-[#FFFFFF] border border-[#E4E4DC] my-8 space-y-4">
            <span className="text-xs font-editorial-mono uppercase tracking-widest text-[#C93B2B]">
              {isVi ? 'Không Có Kết Quả Khớp' : 'No Matching Records'}
            </span>
            <h3 className="text-xl font-bold font-editorial-serif text-[#111215]">
              {isVi ? 'Không tìm thấy bài viết nào phù hợp' : 'No publications matched your query'}
            </h3>
            <p className="text-sm font-editorial-serif text-[#585960] max-w-md mx-auto">
              {isVi
                ? `Không tìm thấy bài viết hoặc ghi chép nào khớp với từ khóa "${query}". Vui lòng thử lại với thuật ngữ khác hoặc xem toàn bộ danh mục.`
                : `We could not find any essays or notes matching "${query}". Try searching with alternate terminology or browse the index directly.`}
            </p>
            <div className="pt-2">
              <Link
                to="/blog"
                className="px-4 py-2 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] transition-colors text-xs font-semibold uppercase tracking-wider inline-block"
              >
                {isVi ? 'Xem Toàn Bộ Bài Viết' : 'Browse Complete Index'}
              </Link>
            </div>
          </div>
        )
      ) : (
        <div className="p-12 text-center border border-dashed border-[#E4E4DC] bg-[#FFFFFF]/60 space-y-3">
          <CornerDownRight className="w-6 h-6 text-[#C93B2B] mx-auto" />
          <h3 className="text-lg font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Nhập từ khóa bên trên để bắt đầu tìm kiếm' : 'Type a term above to begin searching'}
          </h3>
          <p className="text-xs font-editorial-serif text-[#585960] max-w-sm mx-auto">
            {isVi
              ? 'Hệ thống tìm kiếm quét trên toàn bộ tiêu đề, tóm tắt, nội dung bài viết và các thẻ chủ đề.'
              : 'Search indexes titles, subtitles, complete essay bodies, and thematic taxonomy tags.'}
          </p>
        </div>
      )}
    </div>
  );
};
