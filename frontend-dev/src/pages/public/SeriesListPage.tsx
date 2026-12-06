import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Clock, ArrowUpRight, BookOpen } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { SeoHead } from '../../components/common/SeoHead';
import {
  discoveryApi,
  seriesSlug,
  type SeriesSummary,
} from '../../services/discoveryApi';
import { responsiveSource } from '../../lib/cloudinary';

export const SeriesListPage: React.FC = () => {
  const { posts, categories } = useBlog();
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const [seriesList, setSeriesList] = useState<SeriesSummary[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    discoveryApi
      .seriesList()
      .then((data) => {
        if (active) setSeriesList(data);
      })
      .catch(() => {
        if (active) setSeriesList(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [language]);

  const items = useMemo<SeriesSummary[]>(() => {
    if (seriesList && seriesList.length > 0) return seriesList;

    const map = new Map<string, typeof posts>();
    posts
      .filter((p) => p.status === 'published' && p.seriesName)
      .forEach((p) => {
        const name = p.seriesName!.trim();
        if (!map.has(name)) map.set(name, []);
        map.get(name)!.push(p);
      });

    return Array.from(map.entries()).map(([name, group]) => {
      const sorted = [...group].sort(
        (a, b) => (a.seriesOrder ?? 0) - (b.seriesOrder ?? 0),
      );
      const catSet = new Map<string, { name: string; slug: string }>();
      let totalMinutes = 0;
      sorted.forEach((p) => {
        totalMinutes += parseInt(p.readingTime, 10) || 4;
        const cat = categories.find((c) => c.id === p.categoryId);
        if (cat) catSet.set(cat.slug, { name: cat.name, slug: cat.slug });
      });
      return {
        name,
        slug: seriesSlug(name),
        postCount: sorted.length,
        totalReadingMinutes: totalMinutes,
        coverImage: sorted[0]?.coverImage || null,
        description: sorted[0]?.subtitle || null,
        firstPublishedAt: sorted[0]?.publishedAt || null,
        lastPublishedAt: sorted[sorted.length - 1]?.publishedAt || null,
        categories: Array.from(catSet.values()),
      };
    });
  }, [seriesList, posts, categories]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <SeoHead
        title={isVi ? 'Chuỗi Chuyên Đề' : 'Editorial Series'}
        description={
          isVi
            ? 'Tuyển tập các chuỗi bài viết nhiều kỳ chuyên sâu theo từng chủ đề kỹ thuật và thiết kế.'
            : 'Multi-part editorial monographs and technical deep-dives arranged in reading order.'
        }
        canonicalPath="/series"
      />

      <header className="border-b-2 border-[#111215] pb-6 mb-12">
        <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block mb-2">
          {isVi ? 'Chuyên Đề Nhiều Kỳ' : 'Multi-Part Monographs'}
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] tracking-tight">
          {isVi ? 'Chuỗi Bài Viết (Series)' : 'Editorial Series'}
        </h1>
        <p className="mt-2 text-sm sm:text-base font-editorial-serif text-[#585960] max-w-2xl">
          {isVi
            ? 'Các tuyến bài dài kỳ được biên soạn theo trình tự logic để khám phá trọn vẹn một chủ đề.'
            : 'Structured multi-chapter reading tracks curated for deep, sequential exploration.'}
        </p>
      </header>

      {loading && items.length === 0 ? (
        <div className="py-16 text-center text-xs font-editorial-mono uppercase tracking-widest text-[#8E8F96]">
          {isVi ? 'Đang tải chuyên đề...' : 'Loading series...'}
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 text-center border border-[#E4E4DC] bg-[#FFFFFF] space-y-3">
          <Layers className="w-6 h-6 text-[#C93B2B] mx-auto" />
          <h2 className="text-lg font-bold font-editorial-serif text-[#111215]">
            {isVi ? 'Chưa có chuỗi bài viết nào' : 'No series published yet'}
          </h2>
          <p className="text-xs font-editorial-serif text-[#585960]">
            {isVi
              ? 'Các bài viết có gắn tên series sẽ tự động xuất hiện tại đây.'
              : 'Published essays grouped under a series name will appear here automatically.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {items.map((series) => {
            const imgProps = series.coverImage
              ? responsiveSource(
                  series.coverImage,
                  '(min-width: 768px) 50vw, 100vw',
                )
              : null;

            return (
              <Link
                key={series.slug}
                to={`/series/${series.slug}`}
                className="group border border-[#E4E4DC] hover:border-[#111215] bg-[#FFFFFF] flex flex-col transition-colors overflow-hidden"
              >
                {imgProps && (
                  <div className="aspect-[16/9] overflow-hidden border-b border-[#E4E4DC] bg-[#F4F4EE]">
                    <img
                      {...imgProps}
                      alt={series.name}
                      loading="lazy"
                      className="w-full h-full object-cover grayscale contrast-105 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                    />
                  </div>
                )}

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-editorial-mono text-[#8E8F96]">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FDF2F0] text-[#C93B2B] font-bold uppercase text-[10px]">
                        <BookOpen className="w-3 h-3" />
                        {series.postCount} {isVi ? 'chương' : 'parts'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {series.totalReadingMinutes} {isVi ? 'phút đọc' : 'min total'}
                      </span>
                    </div>

                    <h2 className="text-2xl font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug">
                      {series.name}
                    </h2>

                    {series.description && (
                      <p className="text-sm font-editorial-serif text-[#585960] line-clamp-2 leading-relaxed">
                        {series.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#EDEDE6] flex items-center justify-between text-xs font-editorial-sans">
                    <div className="flex flex-wrap gap-1.5">
                      {series.categories.map((c) => (
                        <span
                          key={c.slug}
                          className="text-[10px] font-editorial-mono uppercase px-1.5 py-0.5 bg-[#F4F4EE] text-[#585960]"
                        >
                          {c.name}
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[#111215] group-hover:text-[#C93B2B]">
                      <span>{isVi ? 'Khám phá' : 'Explore'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
