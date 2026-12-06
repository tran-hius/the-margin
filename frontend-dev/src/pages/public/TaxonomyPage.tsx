import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, Clock, Folder, Hash } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { SeoHead } from '../../components/common/SeoHead';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { foldText } from '../../services/discoveryApi';
import { responsiveSource } from '../../lib/cloudinary';

interface TaxonomyPageProps {
  mode: 'category' | 'tag';
}

export const TaxonomyPage: React.FC<TaxonomyPageProps> = ({ mode }) => {
  const { slug = '' } = useParams<{ slug: string }>();
  const { posts, categories, tags } = useBlog();
  const { language, locale } = useLanguage();
  const isVi = language === 'vi';

  const decodedSlug = decodeURIComponent(slug);

  const category = useMemo(() => {
    if (mode !== 'category') return undefined;
    return categories.find(
      (c) =>
        c.slug === decodedSlug ||
        c.id === decodedSlug ||
        foldText(c.name) === foldText(decodedSlug),
    );
  }, [mode, categories, decodedSlug]);

  const tag = useMemo(() => {
    if (mode !== 'tag') return undefined;
    return tags.find(
      (t) =>
        t.slug === decodedSlug ||
        foldText(t.name) === foldText(decodedSlug),
    );
  }, [mode, tags, decodedSlug]);

  const filteredPosts = useMemo(() => {
    const published = posts.filter((p) => p.status === 'published');
    if (mode === 'category') {
      if (!category) return [];
      return published.filter((p) => p.categoryId === category.id);
    }
    const targetName = foldText(tag?.name || decodedSlug);
    return published.filter((p) =>
      p.tags.some((t) => foldText(t) === targetName),
    );
  }, [posts, mode, category, tag, decodedSlug]);

  const heading =
    mode === 'category'
      ? category?.name || decodedSlug
      : `#${tag?.name || decodedSlug}`;

  const description =
    mode === 'category'
      ? category?.description ||
        (isVi
          ? `Tuyển tập bài viết thuộc chuyên mục ${heading}.`
          : `Curated essays filed under ${heading}.`)
      : isVi
        ? `Tất cả các bài viết được gắn thẻ ${heading}.`
        : `All published dispatches tagged with ${heading}.`;

  const canonicalPath =
    mode === 'category' ? `/categories/${slug}` : `/tags/${slug}`;

  const formatDate = (isoStr: string) => {
    if (!isoStr) return '';
    return new Date(isoStr).toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <SeoHead
        title={heading}
        description={description}
        canonicalPath={canonicalPath}
      />

      <div className="mb-6">
        <Breadcrumbs
          items={[
            { label: isVi ? 'Bài Viết' : 'Journal', href: '/blog' },
            { label: heading },
          ]}
        />
      </div>

      <header className="border-b-2 border-[#111215] pb-6 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] mb-2">
            {mode === 'category' ? (
              <Folder className="w-3.5 h-3.5" />
            ) : (
              <Hash className="w-3.5 h-3.5" />
            )}
            <span>
              {mode === 'category'
                ? isVi
                  ? 'Chuyên Mục'
                  : 'Category'
                : isVi
                  ? 'Thẻ Chủ Đề'
                  : 'Topic Tag'}
            </span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] tracking-tight">
            {heading}
          </h1>
          <p className="mt-2 text-sm sm:text-base font-editorial-serif text-[#585960] max-w-2xl">
            {description}
          </p>
        </div>

        <span className="text-xs font-editorial-mono text-[#8E8F96]">
          {filteredPosts.length} {isVi ? 'bài viết' : 'essays'}
        </span>
      </header>

      {filteredPosts.length === 0 ? (
        <div className="p-12 text-center border border-[#E4E4DC] bg-[#FFFFFF] space-y-4">
          <p className="text-sm font-editorial-serif text-[#585960]">
            {isVi
              ? 'Chưa có bài viết nào phù hợp với mục này.'
              : 'No published essays match this taxonomy yet.'}
          </p>
          <Link
            to="/blog"
            className="inline-block px-4 py-2 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] text-xs font-semibold uppercase tracking-wider"
          >
            {isVi ? 'Xem tất cả bài viết' : 'Browse all essays'}
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[#E4E4DC] border-t border-[#E4E4DC]">
          {filteredPosts.map((post) => {
            const imgProps = responsiveSource(
              post.coverImage,
              '(min-width: 768px) 33vw, 100vw',
            );
            return (
              <article
                key={post.id}
                className="py-8 grid grid-cols-1 md:grid-cols-12 gap-6 group items-start"
              >
                <div className="md:col-span-4 overflow-hidden border border-[#E4E4DC] aspect-[16/10] bg-[#F4F4EE]">
                  <Link
                    to={`/blog/${post.slug}`}
                    className="block h-full overflow-hidden"
                  >
                    <img
                      {...imgProps}
                      alt={post.title}
                      loading="lazy"
                      className="w-full h-full object-cover grayscale contrast-105 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                    />
                  </Link>
                </div>

                <div className="md:col-span-8 space-y-3">
                  <div className="flex items-center gap-2 text-[11px] font-editorial-mono text-[#8E8F96]">
                    <span>{formatDate(post.publishedAt)}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {post.readingTime}
                    </span>
                  </div>

                  <Link to={`/blog/${post.slug}`}>
                    <h2 className="text-2xl font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug">
                      {post.title}
                    </h2>
                  </Link>

                  <p className="text-sm sm:text-base font-editorial-serif text-[#585960] leading-relaxed line-clamp-2">
                    {post.subtitle}
                  </p>

                  <div className="pt-2 flex items-center justify-between">
                    <div className="flex flex-wrap gap-1.5">
                      {post.tags.map((t) => (
                        <Link
                          key={t}
                          to={`/tags/${encodeURIComponent(t)}`}
                          className="text-[11px] font-editorial-mono text-[#8E8F96] hover:text-[#C93B2B]"
                        >
                          #{t}
                        </Link>
                      ))}
                    </div>
                    <Link
                      to={`/blog/${post.slug}`}
                      className="text-xs font-semibold uppercase tracking-wider text-[#111215] group-hover:text-[#C93B2B] inline-flex items-center gap-1"
                    >
                      <span>{isVi ? 'Đọc bài' : 'Read'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
