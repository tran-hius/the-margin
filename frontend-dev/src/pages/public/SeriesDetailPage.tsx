import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, Clock, Layers } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { SeoHead } from '../../components/common/SeoHead';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import {
  discoveryApi,
  seriesSlug,
  type SeriesDetail,
} from '../../services/discoveryApi';
import { useReaderStorage } from '../../lib/readerStorage';

export const SeriesDetailPage: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const { posts, categories } = useBlog();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';
  const { history } = useReaderStorage();

  const [detail, setDetail] = useState<SeriesDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    discoveryApi
      .series(slug)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch(() => {
        if (active) setDetail(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, language]);

  const resolved = useMemo<SeriesDetail | null>(() => {
    if (detail) return detail;
    const matched = posts
      .filter(
        (p) =>
          p.status === 'published' &&
          p.seriesName &&
          seriesSlug(p.seriesName) === slug,
      )
      .sort((a, b) => (a.seriesOrder ?? 0) - (b.seriesOrder ?? 0));

    if (matched.length === 0) return null;
    const name = matched[0].seriesName!;
    const mappedPosts = matched.map((p, idx) => {
      const cat = categories.find((c) => c.id === p.categoryId);
      return {
        id: Number(p.id) || idx + 1,
        slug: p.slug,
        title: p.title,
        excerpt: p.subtitle,
        coverImage: p.coverImage || null,
        publishedAt: p.publishedAt || null,
        updatedAt: p.updatedAt || p.publishedAt || new Date().toISOString(),
        seriesName: name,
        seriesOrder: p.seriesOrder ?? idx + 1,
        readingMinutes: parseInt(p.readingTime, 10) || 4,
        category: cat ? { name: cat.name, slug: cat.slug } : null,
      };
    });

    return {
      name,
      slug,
      postCount: mappedPosts.length,
      totalReadingMinutes: mappedPosts.reduce(
        (sum, p) => sum + p.readingMinutes,
        0,
      ),
      coverImage: mappedPosts[0]?.coverImage || null,
      description: mappedPosts[0]?.excerpt || null,
      firstPublishedAt: mappedPosts[0]?.publishedAt || null,
      lastPublishedAt: mappedPosts[mappedPosts.length - 1]?.publishedAt || null,
      categories: [],
      posts: mappedPosts,
    };
  }, [detail, posts, categories, slug]);

  const readSlugs = useMemo(
    () => new Set(history.map((h) => h.slug)),
    [history],
  );

  if (loading && !resolved) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-xs font-editorial-mono uppercase tracking-widest text-[#8E8F96]">
        {isVi ? 'Đang tải chuỗi bài viết...' : 'Loading series...'}
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <span className="text-xs font-editorial-mono uppercase tracking-widest text-[#C93B2B]">
          404
        </span>
        <h1 className="text-3xl font-bold font-editorial-serif text-[#111215]">
          {isVi ? 'Không tìm thấy chuỗi bài viết' : 'Series not found'}
        </h1>
        <Link
          to="/series"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] text-xs font-semibold uppercase tracking-wider"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isVi ? 'Quay lại danh sách Series' : 'Back to Series'}</span>
        </Link>
      </div>
    );
  }

  const completedCount = resolved.posts.filter((p) =>
    readSlugs.has(p.slug),
  ).length;
  const progressPct = resolved.postCount
    ? Math.round((completedCount / resolved.postCount) * 100)
    : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <SeoHead
        title={resolved.name}
        description={
          resolved.description ||
          `${resolved.name} — ${resolved.postCount} ${isVi ? 'chương' : 'parts'}`
        }
        ogImage={resolved.coverImage || undefined}
        canonicalPath={`/series/${resolved.slug}`}
      />

      <div className="mb-6">
        <Breadcrumbs
          items={[
            { label: isVi ? 'Chuỗi Bài Viết' : 'Series', href: '/series' },
            { label: resolved.name },
          ]}
        />
      </div>

      <header className="border-b-2 border-[#111215] pb-8 mb-10 space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-xs font-editorial-mono text-[#8E8F96]">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#FDF2F0] text-[#C93B2B] font-bold uppercase text-[10px]">
            <Layers className="w-3 h-3" />
            {isVi ? 'Chuyên Đề' : 'Series'}
          </span>
          <span>
            {resolved.postCount} {isVi ? 'bài viết' : 'chapters'}
          </span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {resolved.totalReadingMinutes} {isVi ? 'phút đọc' : 'min total'}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] tracking-tight leading-tight">
          {resolved.name}
        </h1>

        {resolved.description && (
          <p className="text-base sm:text-lg font-editorial-serif text-[#585960] leading-relaxed">
            {resolved.description}
          </p>
        )}

        <div className="pt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-editorial-mono text-[#585960]">
            <span>
              {isVi ? 'Tiến độ đọc của bạn' : 'Your reading progress'}
            </span>
            <span>
              {completedCount}/{resolved.postCount} ({progressPct}%)
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#E4E4DC] overflow-hidden">
            <div
              className="h-full bg-[#C93B2B] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </header>

      <ol className="divide-y divide-[#E4E4DC] border border-[#E4E4DC] bg-[#FFFFFF]">
        {resolved.posts.map((post, idx) => {
          const isRead = readSlugs.has(post.slug);
          const dateLabel = post.publishedAt
            ? new Date(post.publishedAt).toLocaleDateString(locale, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : '';

          return (
            <li key={`${post.id}-${post.slug}`} className="p-6 group">
              <div className="flex items-start gap-4">
                <div className="pt-1 shrink-0 flex flex-col items-center gap-1">
                  <span className="text-xs font-editorial-mono font-bold text-[#C93B2B]">
                    {String(post.seriesOrder ?? idx + 1).padStart(2, '0')}
                  </span>
                  {isRead ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#C2C3C8]" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-editorial-mono text-[#8E8F96]">
                    {dateLabel && <span>{dateLabel}</span>}
                    <span>·</span>
                    <span>
                      {post.readingMinutes} {isVi ? 'phút' : 'min'}
                    </span>
                    {isRead && (
                      <span className="text-emerald-700 font-semibold">
                        · {isVi ? 'Đã đọc' : 'Read'}
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/blog/${post.slug}`}
                    className="block text-xl font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug"
                  >
                    {post.title}
                  </Link>

                  {post.excerpt && (
                    <p className="text-sm font-editorial-serif text-[#585960] line-clamp-2">
                      {post.excerpt}
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
