import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Layers } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { SeoHead } from '../../components/common/SeoHead';
import {
  discoveryApi,
  seriesSlug,
  type DiscoveryPost,
} from '../../services/discoveryApi';

interface MonthGroup {
  key: string;
  label: string;
  posts: DiscoveryPost[];
}

interface YearGroup {
  year: number;
  count: number;
  months: MonthGroup[];
}

export const ArchivePage: React.FC = () => {
  const { posts: contextPosts, categories } = useBlog();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';

  const [archivePosts, setArchivePosts] = useState<DiscoveryPost[] | null>(
    null,
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    discoveryApi
      .archive()
      .then((data) => {
        if (active) setArchivePosts(data);
      })
      .catch(() => {
        if (active) setArchivePosts(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [language]);

  const items = useMemo<DiscoveryPost[]>(() => {
    if (archivePosts && archivePosts.length > 0) return archivePosts;
    return contextPosts
      .filter((p) => p.status === 'published')
      .map((p, idx) => {
        const cat = categories.find((c) => c.id === p.categoryId);
        const minutes = parseInt(p.readingTime, 10) || 4;
        return {
          id: Number(p.id) || idx + 1,
          slug: p.slug,
          title: p.title,
          excerpt: p.subtitle,
          coverImage: p.coverImage || null,
          publishedAt: p.publishedAt || null,
          updatedAt: p.updatedAt || p.publishedAt || new Date().toISOString(),
          seriesName: p.seriesName || null,
          seriesOrder: p.seriesOrder ?? null,
          readingMinutes: minutes,
          category: cat ? { name: cat.name, slug: cat.slug } : null,
        };
      });
  }, [archivePosts, contextPosts, categories]);

  const yearGroups = useMemo<YearGroup[]>(() => {
    const byYear = new Map<number, Map<number, DiscoveryPost[]>>();
    const sorted = [...items].sort((a, b) => {
      const da = new Date(a.publishedAt || a.updatedAt).getTime();
      const db = new Date(b.publishedAt || b.updatedAt).getTime();
      return db - da;
    });

    for (const post of sorted) {
      const date = new Date(post.publishedAt || post.updatedAt);
      const year = Number.isNaN(date.getTime())
        ? new Date().getFullYear()
        : date.getFullYear();
      const month = Number.isNaN(date.getTime()) ? 0 : date.getMonth();

      if (!byYear.has(year)) byYear.set(year, new Map());
      const monthMap = byYear.get(year)!;
      if (!monthMap.has(month)) monthMap.set(month, []);
      monthMap.get(month)!.push(post);
    }

    return Array.from(byYear.entries())
      .sort(([a], [b]) => b - a)
      .map(([year, monthMap]) => {
        const months: MonthGroup[] = Array.from(monthMap.entries())
          .sort(([a], [b]) => b - a)
          .map(([monthIdx, monthPosts]) => {
            const label = new Date(year, monthIdx, 1).toLocaleDateString(
              locale,
              { month: 'long' },
            );
            return {
              key: `${year}-${monthIdx}`,
              label,
              posts: monthPosts,
            };
          });
        const count = months.reduce((sum, m) => sum + m.posts.length, 0);
        return { year, count, months };
      });
  }, [items, locale]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <SeoHead
        title={isVi ? 'Lưu Trữ Theo Thời Gian' : 'Chronological Archive'}
        description={
          isVi
            ? 'Toàn bộ các bài tiểu luận và chuyên đề được sắp xếp theo năm và tháng xuất bản.'
            : 'Complete chronological index of published essays and dispatches grouped by year and month.'
        }
        canonicalPath="/archive"
      />

      <header className="border-b-2 border-[#111215] pb-6 mb-12">
        <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block mb-2">
          {isVi ? 'Biên Niên Xuất Bản' : 'Chronological Index'}
        </span>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] tracking-tight">
              {isVi ? 'Kho Lưu Trữ' : 'The Archive'}
            </h1>
            <p className="mt-2 text-sm sm:text-base font-editorial-serif text-[#585960]">
              {isVi
                ? 'Danh mục toàn bộ các bài viết theo dòng thời gian, sắp xếp kiểu tạp chí in.'
                : 'Every published essay and technical monograph organized by publication date.'}
            </p>
          </div>
          <span className="text-xs font-editorial-mono text-[#8E8F96] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#C93B2B]" />
            <span>
              {items.length} {isVi ? 'bài viết' : 'dispatches'}
            </span>
          </span>
        </div>
      </header>

      {loading && items.length === 0 ? (
        <div className="py-16 text-center text-xs font-editorial-mono uppercase tracking-widest text-[#8E8F96]">
          {isVi ? 'Đang tải kho lưu trữ...' : 'Loading archive...'}
        </div>
      ) : yearGroups.length === 0 ? (
        <div className="p-12 text-center border border-[#E4E4DC] bg-[#FFFFFF]">
          <p className="text-sm font-editorial-serif text-[#585960]">
            {isVi
              ? 'Chưa có bài viết nào được xuất bản.'
              : 'No published dispatches in the archive yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-14">
          {yearGroups.map((group) => (
            <section key={group.year} className="space-y-8">
              <div className="flex items-baseline justify-between border-b border-[#111215] pb-2">
                <h2 className="text-3xl sm:text-4xl font-bold font-editorial-mono text-[#111215]">
                  {group.year}
                </h2>
                <span className="text-xs font-editorial-mono text-[#8E8F96]">
                  {group.count} {isVi ? 'bài' : 'entries'}
                </span>
              </div>

              <div className="space-y-8">
                {group.months.map((month) => (
                  <div
                    key={month.key}
                    className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8"
                  >
                    <div className="md:col-span-3">
                      <h3 className="text-xs font-editorial-mono uppercase tracking-widest text-[#C93B2B] font-bold md:sticky md:top-24 pt-1">
                        {month.label}
                      </h3>
                    </div>

                    <div className="md:col-span-9 divide-y divide-[#E4E4DC] border-t border-[#E4E4DC] md:border-t-0">
                      {month.posts.map((post) => {
                        const dateObj = new Date(
                          post.publishedAt || post.updatedAt,
                        );
                        const dayStr = Number.isNaN(dateObj.getTime())
                          ? ''
                          : String(dateObj.getDate()).padStart(2, '0');

                        return (
                          <article
                            key={`${post.id}-${post.slug}`}
                            className="py-4 first:pt-0 group flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-editorial-mono text-[#8E8F96]">
                                {dayStr && (
                                  <span className="text-[#111215] font-bold">
                                    {dayStr}
                                  </span>
                                )}
                                {post.category && (
                                  <Link
                                    to={`/categories/${post.category.slug}`}
                                    className="px-1.5 py-0.5 bg-[#F4F4EE] text-[#111215] hover:bg-[#111215] hover:text-[#FBFBF9] transition-colors uppercase text-[10px]"
                                  >
                                    {post.category.name}
                                  </Link>
                                )}
                                {post.seriesName && (
                                  <Link
                                    to={`/series/${seriesSlug(post.seriesName)}`}
                                    className="inline-flex items-center gap-1 text-[#C93B2B] hover:underline"
                                  >
                                    <Layers className="w-3 h-3" />
                                    <span>{post.seriesName}</span>
                                  </Link>
                                )}
                              </div>
                              <Link
                                to={`/blog/${post.slug}`}
                                className="block text-lg sm:text-xl font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug"
                              >
                                {post.title}
                              </Link>
                            </div>

                            <span className="shrink-0 text-[11px] font-editorial-mono text-[#8E8F96] inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {post.readingMinutes} {isVi ? 'phút' : 'min'}
                            </span>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
