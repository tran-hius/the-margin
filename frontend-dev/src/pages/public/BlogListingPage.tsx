import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Clock, ChevronLeft, ChevronRight, X, ArrowUpRight } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { SeoHead } from '../../components/common/SeoHead';
import { responsiveSource } from '../../lib/cloudinary';

const ITEMS_PER_PAGE = 5;

export const BlogListingPage: React.FC = () => {
  const { posts, categories, tags } = useBlog();
  const { t, locale } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'all';
  const initialTag = searchParams.get('tag') || 'all';
  const initialSearch = searchParams.get('q') || '';
  const initialSort = (searchParams.get('sort') as 'newest' | 'oldest' | 'views') || 'newest';
  const initialPage = parseInt(searchParams.get('page') || '1', 10);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedTag, setSelectedTag] = useState<string>(initialTag);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'views'>(initialSort);
  const [currentPage, setCurrentPage] = useState<number>(initialPage);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (selectedTag !== 'all') params.set('tag', selectedTag);
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (sortBy !== 'newest') params.set('sort', sortBy);
    if (currentPage > 1) params.set('page', currentPage.toString());
    setSearchParams(params, { replace: true });
  }, [selectedCategory, selectedTag, searchQuery, sortBy, currentPage, setSearchParams]);

  const publishedPosts = useMemo(() => {
    return posts.filter((p) => p.status === 'published');
  }, [posts]);

  const filteredPosts = useMemo(() => {
    let result = [...publishedPosts];

    if (selectedCategory !== 'all') {
      result = result.filter((p) => p.categoryId === selectedCategory);
    }

    if (selectedTag !== 'all') {
      result = result.filter((p) => p.tags.includes(selectedTag));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
      }
      if (sortBy === 'views') {
        return (b.views || 0) - (a.views || 0);
      }
      return 0;
    });

    return result;
  }, [publishedPosts, selectedCategory, selectedTag, searchQuery, sortBy]);

  const totalPages = Math.ceil(filteredPosts.length / ITEMS_PER_PAGE) || 1;
  const paginatedPosts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredPosts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredPosts, currentPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getCategoryName = (catId: string) => {
    return categories.find((c) => c.id === catId)?.name || 'General';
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

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedTag('all');
    setSearchQuery('');
    setSortBy('newest');
    setCurrentPage(1);
  };

  const hasActiveFilters =
    selectedCategory !== 'all' || selectedTag !== 'all' || searchQuery.trim() !== '' || sortBy !== 'newest';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <SeoHead title={t('blog.title')} description={t('blog.subtitle')} canonicalPath="/blog" />
      <div className="border-b border-[#111215] pb-6 mb-8">
        <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block mb-2">
          {t('blog.badge')}
        </span>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] tracking-tight">
              {t('blog.title')}
            </h1>
            <p className="mt-2 text-sm sm:text-base font-editorial-serif text-[#585960]">
              {t('blog.subtitle')}
            </p>
          </div>
          <span className="text-xs font-editorial-mono text-[#8E8F96]">
            {t('blog.showing')} {filteredPosts.length} {t('blog.of')} {publishedPosts.length} {t('blog.essays')}
          </span>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-4 sm:p-5 mb-8 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8E8F96] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={t('blog.searchPlaceholder')}
              className="w-full bg-[#FBFBF9] border border-[#E4E4DC] pl-9 pr-8 py-2 text-xs sm:text-sm text-[#111215] placeholder-[#8E8F96] focus:outline-none focus:border-[#111215]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8F96] hover:text-[#111215]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-editorial-sans text-[#8E8F96] uppercase tracking-wider text-[10px]">
              {t('blog.sortBy')}
            </span>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as any);
                setCurrentPage(1);
              }}
              className="bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs font-editorial-sans text-[#111215] focus:outline-none focus:border-[#111215] cursor-pointer"
            >
              <option value="newest">{t('blog.sortNewest')}</option>
              <option value="oldest">{t('blog.sortOldest')}</option>
              <option value="views">{t('blog.sortViews')}</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-[#EDEDE6] flex flex-wrap items-center gap-1.5 text-xs font-editorial-sans">
          <span className="text-[#8E8F96] text-[10px] uppercase tracking-wider mr-2">{t('blog.categoryLabel')}</span>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setCurrentPage(1);
            }}
            className={`px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#111215] text-[#FBFBF9]'
                : 'bg-[#F4F4EE] text-[#585960] hover:text-[#111215]'
            }`}
          >
            {t('blog.allCategories')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setSelectedCategory(cat.id);
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#111215] text-[#FBFBF9]'
                  : 'bg-[#F4F4EE] text-[#585960] hover:text-[#111215]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-1.5 text-xs font-editorial-sans">
          <span className="text-[#8E8F96] text-[10px] uppercase tracking-wider mr-2">{t('blog.tagLabel')}</span>
          <button
            onClick={() => {
              setSelectedTag('all');
              setCurrentPage(1);
            }}
            className={`px-2 py-0.5 text-[11px] font-editorial-mono transition-colors cursor-pointer ${
              selectedTag === 'all'
                ? 'text-[#C93B2B] font-bold underline'
                : 'text-[#8E8F96] hover:text-[#111215]'
            }`}
          >
            {t('blog.allTags')}
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              onClick={() => {
                setSelectedTag(tag.name);
                setCurrentPage(1);
              }}
              className={`px-2 py-0.5 text-[11px] font-editorial-mono transition-colors cursor-pointer ${
                selectedTag === tag.name
                  ? 'text-[#C93B2B] font-bold underline'
                  : 'text-[#8E8F96] hover:text-[#111215]'
              }`}
            >
              #{tag.name}
            </button>
          ))}

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="ml-auto text-xs text-[#C93B2B] hover:underline cursor-pointer flex items-center gap-1"
            >
              <X className="w-3 h-3" />
              <span>{t('blog.resetFilters')}</span>
            </button>
          )}
        </div>
      </div>

      {paginatedPosts.length > 0 ? (
        <div className="divide-y divide-[#E4E4DC] border-t border-[#E4E4DC]">
          {paginatedPosts.map((post) => (
            <article
              key={post.id}
              className="py-8 sm:py-10 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 group items-start"
            >
              <div className="md:col-span-4 overflow-hidden border border-[#E4E4DC] aspect-[16/10] sm:aspect-[4/3] bg-[#F4F4EE]">
                <Link to={`/blog/${post.slug}`} className="block h-full overflow-hidden">
                  <img
                    {...responsiveSource(post.coverImage, '(min-width: 768px) 33vw, 100vw')}
                    alt={post.title}
                    className="w-full h-full object-cover grayscale contrast-105 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500 ease-out"
                    loading="lazy"
                  />
                </Link>
              </div>

              <div className="md:col-span-8 flex flex-col justify-between h-full space-y-3">
                <div>
                  <div className="flex items-center gap-2.5 text-xs font-editorial-sans mb-2">
                    <span className="px-2 py-0.5 bg-[#F4F4EE] text-[#111215] font-semibold uppercase tracking-wider text-[10px]">
                      {getCategoryName(post.categoryId)}
                    </span>
                    <span className="text-[#8E8F96] font-editorial-mono text-[11px]">
                      {formatDate(post.publishedAt)}
                    </span>
                    <span className="text-[#8E8F96]">·</span>
                    <span className="text-[#8E8F96] font-editorial-mono text-[11px] flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {post.readingTime}
                    </span>
                  </div>

                  <Link to={`/blog/${post.slug}`}>
                    <h2 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug">
                      {post.title}
                    </h2>
                  </Link>

                  <p className="mt-3 text-sm sm:text-base font-editorial-serif text-[#585960] leading-relaxed line-clamp-3">
                    {post.subtitle}
                  </p>
                </div>

                <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EDEDE6]">
                  <div className="flex flex-wrap gap-1.5">
                    {post.tags.map((tag) => (
                      <button
                        key={tag}
                        onClick={() => {
                          setSelectedTag(tag);
                          setCurrentPage(1);
                        }}
                        className="text-[11px] font-editorial-mono text-[#8E8F96] hover:text-[#C93B2B] cursor-pointer"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>

                  <Link
                    to={`/blog/${post.slug}`}
                    className="text-xs font-semibold uppercase tracking-wider text-[#111215] group-hover:text-[#C93B2B] inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{t('blog.readEssay')}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="p-12 sm:p-16 text-center border border-[#E4E4DC] bg-[#FFFFFF] my-8 space-y-4">
          <p className="text-xs font-editorial-mono uppercase tracking-widest text-[#C93B2B]">
            {t('blog.zeroRecords')}
          </p>
          <h3 className="text-2xl font-bold font-editorial-serif text-[#111215]">
            {t('blog.noEssaysMatch')}
          </h3>
          <p className="text-sm font-editorial-serif text-[#585960] max-w-md mx-auto">
            {t('blog.tryAdjusting')}
          </p>
          <div className="pt-2">
            <button
              onClick={resetFilters}
              className="px-4 py-2 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] transition-colors text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              {t('blog.resetAllFilters')}
            </button>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-12 pt-6 border-t border-[#E4E4DC] flex items-center justify-between text-xs font-editorial-sans">
          <button
            onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
            disabled={currentPage === 1}
            className={`px-3 py-2 border border-[#E4E4DC] uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
              currentPage === 1
                ? 'text-[#C2C3C8] cursor-not-allowed bg-[#F4F4EE]'
                : 'text-[#111215] hover:bg-[#111215] hover:text-[#FBFBF9] cursor-pointer'
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>{t('blog.previous')}</span>
          </button>

          <div className="flex items-center space-x-1 font-editorial-mono">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={`w-8 h-8 flex items-center justify-center text-xs transition-colors cursor-pointer ${
                  currentPage === page
                    ? 'bg-[#111215] text-[#FBFBF9] font-bold'
                    : 'text-[#585960] hover:bg-[#F4F4EE] hover:text-[#111215]'
                }`}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))}
            disabled={currentPage === totalPages}
            className={`px-3 py-2 border border-[#E4E4DC] uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
              currentPage === totalPages
                ? 'text-[#C2C3C8] cursor-not-allowed bg-[#F4F4EE]'
                : 'text-[#111215] hover:bg-[#111215] hover:text-[#FBFBF9] cursor-pointer'
            }`}
          >
            <span>{t('blog.next')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
