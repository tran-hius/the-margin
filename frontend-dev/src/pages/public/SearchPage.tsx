import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search as SearchIcon,
  X,
  ArrowRight,
  CornerDownRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { SeoHead } from '../../components/common/SeoHead';
import {
  discoveryApi,
  foldText,
  type SearchHit,
  type SearchResponse,
  type TextSegment,
} from '../../services/discoveryApi';

const PAGE_LIMIT = 10;

const HighlightedSegments: React.FC<{ segments: TextSegment[] }> = ({
  segments,
}) => (
  <>
    {segments.map((seg, i) =>
      seg.match ? (
        <mark
          key={i}
          className="bg-[#FDF2F0] text-[#C93B2B] px-0.5 font-semibold"
        >
          {seg.text}
        </mark>
      ) : (
        <React.Fragment key={i}>{seg.text}</React.Fragment>
      ),
    )}
  </>
);

export const SearchPage: React.FC = () => {
  const { posts, categories } = useBlog();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || '';
  const initialPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(initialPage);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [serverResult, setServerResult] = useState<SearchResponse | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (page > 1) params.set('page', String(page));
    setSearchParams(params, { replace: true });
  }, [query, page, setSearchParams]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setServerResult(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await discoveryApi.search(trimmed, {
          page,
          limit: PAGE_LIMIT,
          signal: controller.signal,
        });
        setServerResult(res);
      } catch {
        setServerResult(null);
      } finally {
        setIsSearching(false);
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, page, language]);

  const fallbackHits = useMemo<SearchHit[]>(() => {
    const trimmed = query.trim();
    if (!trimmed || serverResult !== null) return [];
    const folded = foldText(trimmed);

    return posts
      .filter((p) => {
        if (p.status !== 'published') return false;
        return (
          foldText(p.title).includes(folded) ||
          foldText(p.subtitle).includes(folded) ||
          foldText(p.content).includes(folded) ||
          p.tags.some((t) => foldText(t).includes(folded))
        );
      })
      .map((p, idx) => {
        const cat = categories.find((c) => c.id === p.categoryId);
        return {
          id: Number(p.id) || idx + 1,
          slug: p.slug,
          title: p.title,
          titleSegments: [{ text: p.title, match: false }],
          snippet: [{ text: p.subtitle, match: false }],
          coverImage: p.coverImage || null,
          publishedAt: p.publishedAt || null,
          seriesName: p.seriesName || null,
          category: cat ? { name: cat.name, slug: cat.slug } : null,
          readingMinutes: parseInt(p.readingTime, 10) || 4,
          score: 1,
        };
      });
  }, [query, serverResult, posts, categories]);

  const displayedHits = useMemo(() => {
    const base = serverResult ? serverResult.items : fallbackHits;
    if (selectedCategory === 'all') return base;
    return base.filter((hit) => hit.category?.slug === selectedCategory);
  }, [serverResult, fallbackHits, selectedCategory]);

  const totalMatches = serverResult
    ? serverResult.pagination.total
    : displayedHits.length;
  const totalPages = serverResult ? serverResult.pagination.totalPages : 1;

  const formatDate = (isoStr: string | null) => {
    if (!isoStr) return '';
    return new Date(isoStr).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const suggestions = isVi
    ? [
        'Thiết Kế Thụy Sĩ',
        'Nghệ Thuật Chữ',
        'Kiến Trúc',
        'Máy Trạng Thái',
        'Sự Tối Giản',
        'TypeScript',
      ]
    : [
        'Swiss Design',
        'Typography',
        'Architecture',
        'State Machines',
        'Simplicity',
        'TypeScript',
      ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16">
      <SeoHead
        title={
          query.trim()
            ? `${isVi ? 'Tìm kiếm' : 'Search'}: ${query.trim()}`
            : isVi
              ? 'Tìm Kiếm'
              : 'Search'
        }
        description={
          isVi
            ? 'Tìm kiếm toàn văn tiếng Việt không dấu trên toàn bộ kho bài viết của The Margin.'
            : 'Full-text accent-insensitive search across all published essays on The Margin.'
        }
        canonicalPath="/search"
      />

      <div className="border-b border-[#111215] pb-6 mb-8 text-center sm:text-left">
        <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block mb-2">
          {isVi ? 'Kho Dữ Liệu Tìm Kiếm' : 'Search Corpus'}
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold font-editorial-serif text-[#111215]">
          {isVi ? 'Tra Cứu Kho Lưu Trữ' : 'Query the Archive'}
        </h1>
        <p className="mt-2 text-sm font-editorial-serif text-[#585960]">
          {isVi
            ? 'Tìm kiếm toàn văn hỗ trợ tiếng Việt không dấu với đoạn trích nổi bật từ máy chủ.'
            : 'Server-side full-text search with Vietnamese diacritic folding and highlighted snippets.'}
        </p>
      </div>

      <div className="relative mb-6">
        <SearchIcon className="w-5 h-5 text-[#8E8F96] absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder={
            isVi
              ? 'Nhập từ khóa, chủ đề, khái niệm (hỗ trợ không dấu)...'
              : 'Search by keyword, concept, or topic...'
          }
          className="w-full bg-[#FFFFFF] border-2 border-[#111215] pl-12 pr-10 py-3.5 text-base sm:text-lg font-editorial-sans text-[#111215] placeholder-[#8E8F96] focus:outline-none focus:ring-0 shadow-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setPage(1);
            }}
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
            type="button"
            onClick={() => {
              setQuery(sug);
              setPage(1);
            }}
            className="px-2.5 py-1 bg-[#FFFFFF] hover:bg-[#111215] hover:text-[#FBFBF9] border border-[#E4E4DC] text-[#585960] transition-colors cursor-pointer text-xs"
          >
            {sug}
          </button>
        ))}
      </div>

      {query.trim() && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4DC] pb-3 mb-6 text-xs font-editorial-sans">
          <span className="text-[#111215] font-semibold">
            {isSearching
              ? isVi
                ? 'Đang tìm kiếm...'
                : 'Searching...'
              : isVi
                ? `Tìm thấy ${totalMatches} kết quả cho "${query}"`
                : `${totalMatches} ${totalMatches === 1 ? 'match' : 'matches'} discovered for "${query}"`}
          </span>

          {displayedHits.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-[#8E8F96] text-[10px] uppercase">
                {isVi ? 'Lọc:' : 'Filter:'}
              </span>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-[#FFFFFF] border border-[#E4E4DC] px-2 py-1 text-xs text-[#111215] focus:outline-none"
              >
                <option value="all">
                  {isVi ? 'Tất Cả Chủ Đề' : 'All Topics'}
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {query.trim() ? (
        displayedHits.length > 0 ? (
          <>
            <div className="divide-y divide-[#E4E4DC]">
              {displayedHits.map((hit) => (
                <article key={`${hit.id}-${hit.slug}`} className="py-6 group">
                  <div className="flex items-center gap-2.5 text-xs font-editorial-mono text-[#8E8F96] mb-2">
                    {hit.category && (
                      <Link
                        to={`/categories/${hit.category.slug}`}
                        className="px-1.5 py-0.5 bg-[#F4F4EE] text-[#111215] font-semibold uppercase text-[10px] hover:bg-[#111215] hover:text-[#FBFBF9]"
                      >
                        {hit.category.name}
                      </Link>
                    )}
                    {hit.publishedAt && <span>{formatDate(hit.publishedAt)}</span>}
                    <span>·</span>
                    <span>
                      {hit.readingMinutes} {isVi ? 'phút đọc' : 'min read'}
                    </span>
                  </div>

                  <Link to={`/blog/${hit.slug}`}>
                    <h3 className="text-xl sm:text-2xl font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug">
                      <HighlightedSegments segments={hit.titleSegments} />
                    </h3>
                  </Link>

                  <p className="mt-2 text-sm sm:text-base font-editorial-serif text-[#585960] leading-relaxed">
                    <HighlightedSegments segments={hit.snippet} />
                  </p>

                  <div className="mt-3 flex items-center justify-end">
                    <Link
                      to={`/blog/${hit.slug}`}
                      className="text-xs font-semibold uppercase tracking-wider text-[#111215] group-hover:text-[#C93B2B] inline-flex items-center gap-1"
                    >
                      <span>{isVi ? 'Đọc Bài Viết' : 'Read Dispatch'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-8 pt-6 border-t border-[#E4E4DC] flex items-center justify-between text-xs font-editorial-mono">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-2 border border-[#E4E4DC] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>{isVi ? 'Trước' : 'Prev'}</span>
                </button>
                <span className="text-[#585960]">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-2 border border-[#E4E4DC] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <span>{isVi ? 'Sau' : 'Next'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </>
        ) : !isSearching ? (
          <div className="p-12 text-center bg-[#FFFFFF] border border-[#E4E4DC] my-8 space-y-4">
            <span className="text-xs font-editorial-mono uppercase tracking-widest text-[#C93B2B]">
              {isVi ? 'Không Có Kết Quả Khớp' : 'No Matching Records'}
            </span>
            <h3 className="text-xl font-bold font-editorial-serif text-[#111215]">
              {isVi
                ? 'Không tìm thấy bài viết nào phù hợp'
                : 'No publications matched your query'}
            </h3>
            <p className="text-sm font-editorial-serif text-[#585960] max-w-md mx-auto">
              {isVi
                ? `Không tìm thấy bài viết hoặc ghi chép nào khớp với từ khóa "${query}".`
                : `We could not find any essays or notes matching "${query}".`}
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
        ) : null
      ) : (
        <div className="p-12 text-center border border-dashed border-[#E4E4DC] bg-[#FFFFFF]/60 space-y-3">
          <CornerDownRight className="w-6 h-6 text-[#C93B2B] mx-auto" />
          <h3 className="text-lg font-bold font-editorial-serif text-[#111215]">
            {isVi
              ? 'Nhập từ khóa bên trên để bắt đầu tìm kiếm'
              : 'Type a term above to begin searching'}
          </h3>
          <p className="text-xs font-editorial-serif text-[#585960] max-w-sm mx-auto">
            {isVi
              ? 'Mẹo: Nhấn Ctrl+K (hoặc Cmd+K) ở bất kỳ trang nào để mở thanh tìm kiếm nhanh.'
              : 'Tip: Press Ctrl+K (or Cmd+K) from any page to open the global command palette.'}
          </p>
        </div>
      )}
    </div>
  );
};
