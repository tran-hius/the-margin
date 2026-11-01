import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Sparkles, ArrowUpRight } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { SeoHead } from '../../components/common/SeoHead';

export const HomePage: React.FC = () => {
  const { posts, categories, settings } = useBlog();
  const { t, locale } = useLanguage();

  // Published posts only
  const publishedPosts = posts.filter((p) => p.status === 'published');
  const featuredPost = publishedPosts.find((p) => p.featured) || publishedPosts[0];
  const latestPosts = publishedPosts.filter((p) => p.id !== featuredPost?.id).slice(0, 5);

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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <SeoHead canonicalPath="/" />
      {/* Editorial Hero Statement */}
      <section className="border-b border-[#E4E4DC] pb-12 sm:pb-16 mb-12 sm:mb-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-editorial-mono uppercase tracking-widest text-[#C93B2B] mb-4">
              <span className="w-2 h-2 rounded-full bg-[#C93B2B]" />
              <span>{t('home.badge')} {settings.authorName}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-bold font-editorial-serif tracking-tight text-[#111215] leading-[1.15]">
              {t('home.heroTitle')}
            </h1>
            <p className="mt-5 text-base sm:text-lg font-editorial-serif text-[#585960] leading-relaxed max-w-2xl">
              {settings.description}
            </p>
          </div>

          <div className="shrink-0 flex md:flex-col items-start gap-3 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-[#E4E4DC] md:pl-6 text-xs font-editorial-sans text-[#585960]">
            <div>
              <span className="block text-[#8E8F96] font-editorial-mono uppercase tracking-wider text-[10px]">
                {t('home.base')}
              </span>
              <span className="font-medium text-[#111215]">{settings.authorLocation}</span>
            </div>
            <div>
              <span className="block text-[#8E8F96] font-editorial-mono uppercase tracking-wider text-[10px]">
                {t('home.dispatches')}
              </span>
              <span className="font-medium text-[#111215]">{publishedPosts.length} {t('home.essaysOnline')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Lead Story */}
      {featuredPost && (
        <section className="mb-16 sm:mb-20">
          <div className="flex items-center justify-between border-b border-[#111215] pb-2 mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest font-editorial-sans text-[#111215] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#C93B2B]" />
              <span>{t('home.leadDispatch')}</span>
            </h2>
            <span className="text-xs font-editorial-mono text-[#8E8F96]">
              {formatDate(featuredPost.publishedAt)}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Visual Cover */}
            <div className="lg:col-span-7 overflow-hidden border border-[#E4E4DC] group">
              <Link to={`/blog/${featuredPost.slug}`} className="block overflow-hidden">
                <img
                  src={featuredPost.coverImage}
                  alt={featuredPost.title}
                  className="w-full h-72 sm:h-96 object-cover grayscale contrast-105 group-hover:grayscale-0 group-hover:scale-[1.02] transition-all duration-500 ease-out"
                />
              </Link>
              {featuredPost.coverCaption && (
                <p className="p-2.5 text-[11px] font-editorial-mono text-[#8E8F96] bg-[#FFFFFF] border-t border-[#E4E4DC]">
                  {featuredPost.coverCaption}
                </p>
              )}
            </div>

            {/* Narrative Content */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center gap-3 text-xs font-editorial-sans mb-3">
                  <span className="px-2 py-0.5 bg-[#FDF2F0] text-[#C93B2B] font-semibold uppercase tracking-wider text-[10px] border border-[#F2C5C0]">
                    {getCategoryName(featuredPost.categoryId)}
                  </span>
                  <span className="text-[#8E8F96] flex items-center gap-1 font-editorial-mono">
                    <Clock className="w-3 h-3" />
                    {featuredPost.readingTime}
                  </span>
                </div>

                <Link to={`/blog/${featuredPost.slug}`} className="group">
                  <h3 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug">
                    {featuredPost.title}
                  </h3>
                </Link>

                <p className="mt-3 text-base font-editorial-serif text-[#585960] leading-relaxed line-clamp-4">
                  {featuredPost.subtitle}
                </p>
              </div>

              <div className="pt-4 border-t border-[#EDEDE6] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src={featuredPost.author.avatar}
                    alt={featuredPost.author.name}
                    className="w-7 h-7 rounded-full object-cover border border-[#E4E4DC]"
                  />
                  <span className="text-xs font-medium text-[#111215] font-editorial-sans">
                    {featuredPost.author.name}
                  </span>
                </div>

                <Link
                  to={`/blog/${featuredPost.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#111215] hover:text-[#C93B2B] transition-colors"
                >
                  <span>{t('home.readArticle')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Grid: Latest Dispatches */}
      <section className="mb-16 sm:mb-20">
        <div className="flex items-center justify-between border-b border-[#111215] pb-2 mb-8">
          <h2 className="text-xs font-bold uppercase tracking-widest font-editorial-sans text-[#111215]">
            {t('home.recentDispatches')}
          </h2>
          <Link
            to="/blog"
            className="text-xs font-semibold uppercase tracking-wider text-[#C93B2B] hover:underline flex items-center gap-1"
          >
            <span>{t('home.viewAll')} ({publishedPosts.length})</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="divide-y divide-[#E4E4DC]">
          {latestPosts.map((post) => (
            <article
              key={post.id}
              className="py-6 sm:py-8 group grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-baseline"
            >
              {/* Meta column */}
              <div className="md:col-span-3 text-xs font-editorial-sans text-[#8E8F96] space-y-1">
                <span className="inline-block px-1.5 py-0.5 bg-[#F4F4EE] text-[#585960] text-[10px] font-semibold uppercase tracking-wider">
                  {getCategoryName(post.categoryId)}
                </span>
                <div className="flex items-center gap-2 font-editorial-mono text-[11px] pt-1">
                  <span>{formatDate(post.publishedAt)}</span>
                  <span>·</span>
                  <span>{post.readingTime}</span>
                </div>
              </div>

              {/* Title and Excerpt */}
              <div className="md:col-span-7 space-y-2">
                <Link to={`/blog/${post.slug}`}>
                  <h3 className="text-xl sm:text-2xl font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug">
                    {post.title}
                  </h3>
                </Link>
                <p className="text-sm sm:text-base font-editorial-serif text-[#585960] leading-relaxed line-clamp-2">
                  {post.subtitle}
                </p>
              </div>

              {/* Action column */}
              <div className="md:col-span-2 flex justify-start md:justify-end items-center">
                <Link
                  to={`/blog/${post.slug}`}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-semibold uppercase tracking-wider text-[#111215] hover:text-[#C93B2B] inline-flex items-center gap-1"
                >
                  <span>{t('home.read')}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Categories Taxonomy Section */}
      <section className="mb-16 sm:mb-20 border-t border-[#E4E4DC] pt-12">
        <div className="flex items-center justify-between border-b border-[#111215] pb-2 mb-6">
          <h2 className="text-xs font-bold uppercase tracking-widest font-editorial-sans text-[#111215]">
            {t('home.taxonomyTopics')}
          </h2>
          <span className="text-xs font-editorial-mono text-[#8E8F96]">
            {categories.length} {t('home.curatedTopics')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => {
            const count = publishedPosts.filter((p) => p.categoryId === cat.id).length;
            return (
              <Link
                key={cat.id}
                to={`/blog?category=${cat.id}`}
                className="p-5 bg-[#FFFFFF] border border-[#E4E4DC] hover:border-[#111215] transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-editorial-mono text-[#8E8F96] mb-3">
                    <span className="text-[10px] uppercase tracking-wider">{t('home.category')}</span>
                    <span className="font-semibold text-[#111215]">{count} {t('home.essaysCount')}</span>
                  </div>
                  <h3 className="text-lg font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-2 text-xs font-editorial-serif text-[#585960] leading-relaxed line-clamp-3">
                    {cat.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#EDEDE6] flex items-center justify-between text-xs font-editorial-sans text-[#8E8F96] group-hover:text-[#111215]">
                  <span>{t('home.exploreTopic')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Author Brief Highlight */}
      <section className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 sm:p-10 mb-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-3">
            <img
              src={settings.authorAvatar}
              alt={settings.authorName}
              className="w-24 h-24 sm:w-32 sm:h-32 object-cover grayscale contrast-105 border border-[#E4E4DC]"
            />
          </div>
          <div className="md:col-span-9 space-y-3">
            <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B]">
              {t('home.authorColophon')}
            </span>
            <h3 className="text-2xl font-bold font-editorial-serif text-[#111215]">
              {settings.authorName} — {settings.authorRole}
            </h3>
            <p className="text-sm sm:text-base font-editorial-serif text-[#585960] leading-relaxed">
              {settings.authorBio}
            </p>
            <div className="pt-2">
              <Link
                to="/about"
                className="text-xs font-semibold uppercase tracking-wider text-[#111215] hover:text-[#C93B2B] inline-flex items-center gap-1.5"
              >
                <span>{t('home.readManifesto')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
