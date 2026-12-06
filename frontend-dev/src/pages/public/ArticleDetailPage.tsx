import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Clock,
  Calendar,
  Eye,
  Copy,
  Check,
  ArrowLeft,
  ArrowRight,
  MessageSquare,
  Send,
  List,
  Reply,
  X,
} from 'lucide-react';
import { TwitterIcon, LinkedinIcon } from '../../components/common/BrandIcons';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import {
  ArticleContent,
  slugifyHeading,
} from '../../components/common/ArticleContent';
import { SeoHead } from '../../components/common/SeoHead';
import {
  ReadingControls,
  useReadingPreferences,
} from '../../components/public/ReadingControls';
import { ArticleEngagementBar } from '../../components/public/ArticleEngagementBar';
import {
  ImageLightbox,
  LightboxHintBadge,
  type LightboxImage,
} from '../../components/common/ImageLightbox';
import { responsiveSource } from '../../lib/cloudinary';
import { readerStorage } from '../../lib/readerStorage';
import { seriesSlug } from '../../services/discoveryApi';
import { usePostBySlug } from '../../hooks/usePosts';
import { usePostComments, useSubmitComment } from '../../hooks/useComments';
import { apiClient } from '../../services/apiClient';
import type { Comment } from '../../types/blog';

export const ArticleDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { posts, categories, settings } = useBlog();
  const { showToast } = useToast();
  const { language, t, locale } = useLanguage();
  const isVi = language === 'vi';

  const defaultCategoryId = categories[0]?.id ?? '';
  const { post: fetchedPost, isLoading: isLoadingPost } = usePostBySlug(
    slug,
    settings,
    defaultCategoryId,
  );

  // Fallback to already-loaded posts list while detail query hydrates
  const post = useMemo(() => {
    if (fetchedPost) return fetchedPost;
    return posts.find((p) => p.slug === slug || p.id === slug) ?? null;
  }, [fetchedPost, posts, slug]);

  const postId = post?.id;
  const postSlug = post?.slug;
  const postContent = post?.content;

  const [liveViews, setLiveViews] = useState<number | null>(null);
  const recordedSlugRef = useRef<string | null>(null);

  // Reset optimistic view count when navigating to another article
  useEffect(() => {
    setLiveViews(null);
  }, [postSlug]);

  // Record deduplicated post view via real backend API
  useEffect(() => {
    if (!postSlug || recordedSlugRef.current === postSlug) return;
    recordedSlugRef.current = postSlug;
    const referrer =
      typeof document !== 'undefined' && document.referrer
        ? document.referrer
        : undefined;
    void apiClient
      .recordPostView(postSlug, referrer)
      .then((res) => {
        setLiveViews(res.viewsCount);
      })
      .catch(() => undefined);
  }, [postSlug]);

  // Load real approved comments from backend API
  const { comments: postComments, isLoading: isLoadingComments } =
    usePostComments(postId);
  const submitCommentMutation = useSubmitComment();

  const [copiedLink, setCopiedLink] = useState(false);
  const [commentName, setCommentName] = useState('');
  const [commentEmail, setCommentEmail] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [honeypotWebsite, setHoneypotWebsite] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: number; authorName: string } | null>(
    null,
  );
  const [commentSuccess, setCommentSuccess] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');
  const [coverLightbox, setCoverLightbox] = useState<LightboxImage | null>(null);
  const { prefs, setPrefs } = useReadingPreferences();

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - doc.clientHeight;
      setReadProgress(
        scrollable > 0 ? Math.min(100, (doc.scrollTop / scrollable) * 100) : 0,
      );
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Record reading history locally
  useEffect(() => {
    if (post?.slug && post?.title) {
      readerStorage.markRead({ slug: post.slug, title: post.title });
    }
  }, [post?.slug, post?.title]);
  const tableOfContents = useMemo(() => {
    if (!postContent) return [];
    const lines = postContent.split('\n');
    const items: { id: string; title: string; level: number }[] = [];

    lines.forEach((line) => {
      if (line.startsWith('## ')) {
        const rawTitle = line.replace('## ', '').trim();
        const title = rawTitle.replace(/[`*_~]/g, '');
        const id = slugifyHeading(rawTitle);
        items.push({ id, title, level: 2 });
      } else if (line.startsWith('### ')) {
        const rawTitle = line.replace('### ', '').trim();
        const title = rawTitle.replace(/[`*_~]/g, '');
        const id = slugifyHeading(rawTitle);
        items.push({ id, title, level: 3 });
      }
    });

    return items;
  }, [postContent]);

  // TOC Scrollspy via IntersectionObserver
  useEffect(() => {
    if (tableOfContents.length === 0) {
      setActiveHeadingId('');
      return;
    }

    const elements = tableOfContents
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          );
        if (visible[0]?.target.id) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      { rootMargin: '-88px 0px -65% 0px', threshold: 0 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [tableOfContents]);

  const totalCommentsCount = useMemo(() => {
    return postComments.reduce(
      (sum, item) => sum + 1 + (item.replies?.length ?? 0),
      0,
    );
  }, [postComments]);

  const category = categories.find((c) => c.id === post?.categoryId);

  const publishedPosts = useMemo(() => {
    return posts.filter((p) => p.status === 'published');
  }, [posts]);

  const currentIndex = publishedPosts.findIndex((p) => p.id === post?.id);
  const prevPost = currentIndex > 0 ? publishedPosts[currentIndex - 1] : null;
  const nextPost =
    currentIndex >= 0 && currentIndex < publishedPosts.length - 1
      ? publishedPosts[currentIndex + 1]
      : null;

  const seriesPosts = useMemo(() => {
    if (!post?.seriesName) return [];
    return publishedPosts
      .filter((p) => p.seriesName === post.seriesName)
      .sort((a, b) => (a.seriesOrder ?? 0) - (b.seriesOrder ?? 0));
  }, [publishedPosts, post]);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    return publishedPosts
      .filter(
        (p) =>
          p.id !== post.id &&
          (p.categoryId === post.categoryId ||
            p.tags.some((tg) => post.tags.includes(tg))),
      )
      .slice(0, 3);
  }, [publishedPosts, post]);

  if (!post && isLoadingPost) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-xs font-editorial-mono uppercase tracking-widest text-[#8E8F96]">
          {isVi ? 'Đang tải bài viết...' : 'Loading dispatch...'}
        </p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <span className="text-xs font-editorial-mono uppercase tracking-widest text-[#C93B2B]">
          {t('article.notFoundBadge')}
        </span>
        <h1 className="text-3xl font-bold font-editorial-serif text-[#111215] mt-2 mb-4">
          {t('article.notFoundTitle')}
        </h1>
        <p className="text-sm font-editorial-serif text-[#585960] mb-8">
          {t('article.notFoundDesc')}
        </p>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] transition-colors text-xs font-semibold uppercase tracking-wider"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('article.returnIndex')}</span>
        </Link>
      </div>
    );
  }

  const displayedViews = liveViews ?? post.views;

  const handleCopyLink = () => {
    void navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    showToast({
      type: 'success',
      title: 'Permalink Copied',
      message: 'Article link has been copied to your clipboard.',
    });
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentName.trim() || !commentEmail.trim() || !commentContent.trim()) {
      showToast({
        type: 'error',
        title: 'Incomplete Submission',
        message: 'Please complete all fields before submitting your comment.',
      });
      return;
    }

    if (!commentEmail.includes('@')) {
      showToast({
        type: 'error',
        title: 'Invalid Email',
        message: 'Please enter a valid email address.',
      });
      return;
    }

    try {
      await submitCommentMutation.mutateAsync({
        postId: post.id,
        parentId: replyTo?.id ?? null,
        authorName: commentName.trim(),
        authorEmail: commentEmail.trim(),
        content: commentContent.trim(),
        website: honeypotWebsite || undefined,
      });
      setCommentSuccess(true);
      setCommentName('');
      setCommentEmail('');
      setCommentContent('');
      setHoneypotWebsite('');
      setReplyTo(null);
      showToast({
        type: 'success',
        title: isVi ? 'Đã gửi bình luận' : 'Comment Submitted',
        message: isVi
          ? 'Bình luận của bạn đã được ghi nhận và đang chờ ban biên tập phê duyệt.'
          : 'Your commentary has been received and queued for editorial review.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: isVi ? 'Không thể gửi bình luận' : 'Submission Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to submit comment right now.',
      });
    }
  };

  const formatDate = (isoStr: string) => {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    return d.toLocaleDateString(locale, {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const renderCommentCard = (com: Comment, isReply = false) => (
    <div
      key={com.id}
      className={`p-5 bg-[#FFFFFF] border text-left space-y-3 ${
        com.isAdminReply
          ? 'border-[#111215] bg-[#FBFBF9]'
          : 'border-[#E4E4DC]'
      } ${isReply ? 'ml-6 sm:ml-10 border-l-2 border-l-[#C93B2B]' : ''}`}
    >
      <div className="flex items-center justify-between text-xs gap-2">
        <div className="flex items-center gap-2.5">
          {com.authorAvatar ? (
            <img
              src={com.authorAvatar}
              alt={com.authorName}
              className="w-7 h-7 rounded-full object-cover border border-[#E4E4DC]"
            />
          ) : (
            <div className="w-7 h-7 bg-[#111215] text-white flex items-center justify-center font-bold font-editorial-mono text-xs">
              {com.authorName.charAt(0).toUpperCase()}
            </div>
          )}
          <span className="font-bold text-[#111215] font-editorial-sans">
            {com.authorName}
          </span>
          {com.isAdminReply && (
            <span className="px-1.5 py-0.5 bg-[#111215] text-[#FBFBF9] text-[10px] font-editorial-mono uppercase tracking-wider">
              {isVi ? 'Tác giả' : 'Author'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[#8E8F96] font-editorial-mono text-[11px]">
            {formatDate(com.createdAt)}
          </span>
          {!isReply && (
            <button
              type="button"
              onClick={() => {
                setReplyTo({
                  id: Number(com.id),
                  authorName: com.authorName,
                });
                document
                  .getElementById('comment-form')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="text-[11px] font-editorial-sans text-[#585960] hover:text-[#C93B2B] inline-flex items-center gap-1 cursor-pointer"
            >
              <Reply className="w-3 h-3" />
              <span>{isVi ? 'Trả lời' : 'Reply'}</span>
            </button>
          )}
        </div>
      </div>
      <div className="text-sm font-editorial-serif text-[#27282D] leading-relaxed">
        <ArticleContent
          content={com.content}
          enableDropCap={false}
          variant="comment"
        />
      </div>
    </div>
  );

  return (
    <article className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div
        className="fixed top-0 left-0 z-50 h-[3px] bg-[#C93B2B] transition-[width] duration-100"
        style={{ width: `${readProgress}%` }}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(readProgress)}
      />
      <SeoHead
        title={post.seo.metaTitle || post.title}
        description={post.seo.metaDescription || post.subtitle}
        ogImage={post.coverImage}
        ogSlug={post.slug}
        ogType="article"
        canonicalPath={`/blog/${post.slug}`}
        publishedTime={post.publishedAt}
        authorName={post.author.name}
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.seo.metaDescription || post.subtitle,
            image: post.coverImage || undefined,
            datePublished: post.publishedAt,
            dateModified: post.updatedAt || post.publishedAt,
            author: {
              '@type': 'Person',
              name: post.author.name,
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: t('article.journal'),
                item: `${window.location.origin}/blog`,
              },
              ...(category
                ? [
                    {
                      '@type': 'ListItem',
                      position: 2,
                      name: category.name,
                      item: `${window.location.origin}/categories/${category.slug}`,
                    },
                  ]
                : []),
              {
                '@type': 'ListItem',
                position: category ? 3 : 2,
                name: post.title,
                item: `${window.location.origin}/blog/${post.slug}`,
              },
            ],
          },
        ]}
      />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs
          items={[
            { label: t('article.journal'), href: '/blog' },
            {
              label: category?.name || 'Essays',
              href: category ? `/categories/${category.slug}` : '/blog',
            },
            { label: post.title },
          ]}
        />
        <ReadingControls prefs={prefs} onChange={setPrefs} />
      </div>

      <header className="border-b border-[#E4E4DC] pb-8 mb-8 max-w-4xl">
        <div className="flex flex-wrap items-center gap-3 text-xs font-editorial-sans mb-4">
          <Link
            to={category ? `/categories/${category.slug}` : '/blog'}
            className="px-2.5 py-1 bg-[#FDF2F0] text-[#C93B2B] font-semibold uppercase tracking-wider text-[10px] border border-[#F2C5C0] hover:bg-[#C93B2B] hover:text-white transition-colors"
          >
            {category?.name || 'General'}
          </Link>
          <span className="text-[#8E8F96] font-editorial-mono text-[11px] flex items-center gap-1">
            <Calendar className="w-3 h-3" />
            {formatDate(post.publishedAt)}
          </span>
          <span className="text-[#8E8F96]">·</span>
          <span className="text-[#8E8F96] font-editorial-mono text-[11px] flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {post.readingTime}
          </span>
          <span className="text-[#8E8F96]">·</span>
          <span className="text-[#8E8F96] font-editorial-mono text-[11px] flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {displayedViews.toLocaleString()} {t('article.views')}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-bold font-editorial-serif text-[#111215] tracking-tight leading-[1.15]">
          {post.title}
        </h1>

        <p className="mt-6 text-lg sm:text-2xl font-editorial-serif italic text-[#585960] leading-relaxed">
          {post.subtitle}
        </p>

        <div className="mt-8 pt-6 border-t border-[#EDEDE6] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={post.author.avatar}
              alt={post.author.name}
              className="w-10 h-10 rounded-full object-cover border border-[#E4E4DC]"
            />
            <div>
              <span className="block text-sm font-bold font-editorial-sans text-[#111215]">
                {post.author.name}
              </span>
              <span className="block text-xs font-editorial-mono text-[#8E8F96]">
                {post.author.role}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLink}
              className="p-2 border border-[#E4E4DC] hover:border-[#111215] text-[#585960] hover:text-[#111215] bg-[#FFFFFF] transition-colors cursor-pointer"
              title="Copy permalink"
            >
              {copiedLink ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(window.location.href)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 border border-[#E4E4DC] hover:border-[#111215] text-[#585960] hover:text-[#111215] bg-[#FFFFFF] transition-colors"
              title="Share on X / Twitter"
            >
              <TwitterIcon className="w-4 h-4" />
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 border border-[#E4E4DC] hover:border-[#111215] text-[#585960] hover:text-[#111215] bg-[#FFFFFF] transition-colors"
              title="Share on LinkedIn"
            >
              <LinkedinIcon className="w-4 h-4" />
            </a>
          </div>
        </div>
      </header>

      <figure className="mb-12 border border-[#E4E4DC] overflow-hidden bg-[#FFFFFF]">
        <button
          type="button"
          onClick={() =>
            setCoverLightbox({
              src: post.coverImage,
              alt: post.title,
              caption: post.coverCaption || post.title,
            })
          }
          className="group/img relative block w-full text-left cursor-zoom-in"
        >
          <img
            {...responsiveSource(
              post.coverImage,
              '(min-width: 1200px) 1152px, 100vw',
            )}
            alt={post.title}
            className="w-full max-h-[560px] object-cover grayscale contrast-105"
          />
          <LightboxHintBadge />
        </button>
        {post.coverCaption && (
          <figcaption className="p-3 text-xs font-editorial-mono text-[#8E8F96] border-t border-[#E4E4DC] bg-[#FFFFFF]">
            {post.coverCaption}
          </figcaption>
        )}
      </figure>

      <div
        className={`grid grid-cols-1 ${
          prefs.focusMode ? '' : 'lg:grid-cols-12'
        } gap-12 items-start`}
      >
        <div
          className={
            prefs.focusMode
              ? 'max-w-[740px] mx-auto w-full'
              : 'lg:col-span-8 max-w-[720px]'
          }
        >
          <ArticleContent
            content={post.content}
            enableDropCap={true}
            fontScale={prefs.fontScale}
            lineSpacing={prefs.lineSpacing}
          />

          <ArticleEngagementBar
            slug={post.slug}
            title={post.title}
            excerpt={post.subtitle}
            coverImage={post.coverImage}
          />

          <div className="mt-8 pt-6 border-t border-[#E4E4DC] flex flex-wrap items-center gap-2">
            <span className="text-xs font-editorial-mono uppercase tracking-wider text-[#8E8F96] mr-2">
              {t('article.categorizedUnder')}
            </span>
            {post.tags.map((tag) => (
              <Link
                key={tag}
                to={`/tags/${encodeURIComponent(tag)}`}
                className="px-2 py-1 bg-[#F4F4EE] hover:bg-[#111215] hover:text-[#FBFBF9] text-xs font-editorial-mono text-[#585960] transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </div>

          <div className="mt-12 pt-8 border-t border-[#E4E4DC] grid grid-cols-1 sm:grid-cols-2 gap-6">
            {prevPost ? (
              <Link
                to={`/blog/${prevPost.slug}`}
                className="p-5 border border-[#E4E4DC] hover:border-[#111215] bg-[#FFFFFF] transition-colors group block text-left"
              >
                <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#8E8F96] flex items-center gap-1 mb-1">
                  <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
                  <span>{t('article.prevDispatch')}</span>
                </span>
                <h4 className="text-sm font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors line-clamp-2">
                  {prevPost.title}
                </h4>
              </Link>
            ) : (
              <div className="p-5 border border-dashed border-[#E4E4DC] text-xs text-[#8E8F96] font-editorial-mono flex items-center">
                {t('article.beginningArchive')}
              </div>
            )}

            {nextPost ? (
              <Link
                to={`/blog/${nextPost.slug}`}
                className="p-5 border border-[#E4E4DC] hover:border-[#111215] bg-[#FFFFFF] transition-colors group block text-left sm:text-right"
              >
                <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#8E8F96] flex items-center justify-start sm:justify-end gap-1 mb-1">
                  <span>{t('article.nextDispatch')}</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </span>
                <h4 className="text-sm font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors line-clamp-2">
                  {nextPost.title}
                </h4>
              </Link>
            ) : (
              <div className="p-5 border border-dashed border-[#E4E4DC] text-xs text-[#8E8F96] font-editorial-mono flex items-center justify-end">
                {t('article.latestPublication')}
              </div>
            )}
          </div>

          <section
            className="mt-16 pt-12 border-t border-[#111215]"
            id="comments"
          >
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-bold font-editorial-serif text-[#111215] flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#C93B2B]" />
                <span>
                  {t('article.correspondence')} ({totalCommentsCount})
                </span>
              </h3>
              <span className="text-xs font-editorial-mono text-[#8E8F96]">
                {t('article.moderated')}
              </span>
            </div>

            {isLoadingComments ? (
              <p className="text-xs font-editorial-mono text-[#8E8F96] mb-8">
                {isVi ? 'Đang tải bình luận...' : 'Loading correspondence...'}
              </p>
            ) : postComments.length > 0 ? (
              <div className="space-y-4 mb-12">
                {postComments.map((com) => (
                  <div key={com.id} className="space-y-3">
                    {renderCommentCard(com, false)}
                    {com.replies && com.replies.length > 0 && (
                      <div className="space-y-3">
                        {com.replies.map((reply) =>
                          renderCommentCard(reply, true),
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm font-editorial-serif text-[#8E8F96] italic mb-8">
                {t('article.noComments')}
              </p>
            )}

            <div
              id="comment-form"
              className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 sm:p-8"
            >
              <h4 className="text-base font-bold font-editorial-sans uppercase tracking-wider text-[#111215] mb-2">
                {t('article.contributeTitle')}
              </h4>
              <p className="text-xs font-editorial-serif text-[#585960] mb-6">
                {t('article.contributeDesc')}
              </p>

              {replyTo && (
                <div className="mb-4 px-3 py-2 bg-[#F4F4EE] border border-[#E4E4DC] text-xs flex items-center justify-between">
                  <span className="font-editorial-sans text-[#111215]">
                    {isVi ? 'Đang trả lời ' : 'Replying to '}
                    <strong>{replyTo.authorName}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="text-[#8E8F96] hover:text-[#C93B2B] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {commentSuccess && (
                <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{t('article.commentQueued')}</span>
                </div>
              )}

              <form
                onSubmit={(e) => void handleCommentSubmit(e)}
                className="space-y-4"
              >
                {/* Honeypot anti-spam trap */}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypotWebsite}
                  onChange={(e) => setHoneypotWebsite(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-editorial-sans uppercase tracking-wider font-semibold text-[#111215] mb-1">
                      {t('article.fullName')}
                    </label>
                    <input
                      type="text"
                      required
                      value={commentName}
                      onChange={(e) => setCommentName(e.target.value)}
                      placeholder="e.g. Marcus Thorne"
                      className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs text-[#111215] focus:outline-none focus:border-[#111215]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-editorial-sans uppercase tracking-wider font-semibold text-[#111215] mb-1">
                      {t('article.emailAddress')}{' '}
                      <span className="text-[#8E8F96] font-normal">
                        {t('article.neverPublished')}
                      </span>
                    </label>
                    <input
                      type="email"
                      required
                      value={commentEmail}
                      onChange={(e) => setCommentEmail(e.target.value)}
                      placeholder="e.g. marcus@institution.ch"
                      className="w-full bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs text-[#111215] focus:outline-none focus:border-[#111215]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-editorial-sans uppercase tracking-wider font-semibold text-[#111215] mb-1">
                    {t('article.yourCommentary')}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={commentContent}
                    onChange={(e) => setCommentContent(e.target.value)}
                    placeholder={t('article.commentPlaceholder')}
                    className="w-full bg-[#FBFBF9] border border-[#E4E4DC] p-3 text-xs sm:text-sm font-editorial-serif text-[#111215] focus:outline-none focus:border-[#111215]"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitCommentMutation.isPending}
                    className="px-5 py-2.5 bg-[#111215] hover:bg-[#C93B2B] text-[#FBFBF9] text-xs font-semibold uppercase tracking-wider transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {submitCommentMutation.isPending
                        ? t('article.submitting')
                        : t('article.submitComment')}
                    </span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>

        {!prefs.focusMode && (
        <aside className="lg:col-span-4 space-y-8 sticky top-24">
          {seriesPosts.length > 1 && post.seriesName && (
            <div className="bg-[#FFFFFF] border border-[#C93B2B]/40 p-5">
              <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block mb-1">
                {language === 'vi' ? 'Chuỗi bài viết' : 'Article Series'}
              </span>
              <Link
                to={`/series/${seriesSlug(post.seriesName)}`}
                className="block text-sm font-bold font-editorial-serif text-[#111215] hover:text-[#C93B2B] pb-3 mb-3 border-b border-[#E4E4DC] transition-colors"
              >
                {post.seriesName}
              </Link>
              <ol className="space-y-2">
                {seriesPosts.map((sp, idx) => {
                  const current = sp.id === post.id;
                  return (
                    <li key={sp.id} className="flex gap-2 text-xs">
                      <span className="font-editorial-mono text-[#8E8F96]">
                        {sp.seriesOrder ?? idx + 1}.
                      </span>
                      {current ? (
                        <span className="font-bold text-[#C93B2B] font-editorial-serif">
                          {sp.title}
                        </span>
                      ) : (
                        <Link
                          to={`/blog/${sp.slug}`}
                          className="text-[#585960] hover:text-[#C93B2B] font-editorial-serif transition-colors"
                        >
                          {sp.title}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {tableOfContents.length > 0 && (
            <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5">
              <div className="flex items-center gap-2 pb-3 mb-3 border-b border-[#E4E4DC] text-xs font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
                <List className="w-4 h-4 text-[#C93B2B]" />
                <span>{t('article.toc')}</span>
              </div>
              <nav className="space-y-2 text-xs font-editorial-sans">
                {tableOfContents.map((item) => {
                  const isActive = activeHeadingId === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className={`block transition-colors leading-relaxed border-l-2 pl-2.5 ${
                        isActive
                          ? 'border-[#C93B2B] text-[#C93B2B] font-semibold'
                          : 'border-transparent hover:text-[#C93B2B]'
                      } ${
                        item.level === 3
                          ? 'ml-3 text-[#8E8F96]'
                          : 'text-[#585960] font-medium'
                      }`}
                    >
                      {item.title}
                    </a>
                  );
                })}
              </nav>
            </div>
          )}

          <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5">
            <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#8E8F96] block mb-2">
              {t('article.aboutAuthor')}
            </span>
            <div className="flex items-center gap-3 mb-3">
              <img
                src={post.author.avatar}
                alt={post.author.name}
                className="w-10 h-10 rounded-full object-cover border border-[#E4E4DC]"
              />
              <div>
                <span className="text-sm font-bold font-editorial-serif text-[#111215] block">
                  {post.author.name}
                </span>
                <span className="text-xs text-[#8E8F96] font-editorial-mono">
                  {post.author.role}
                </span>
              </div>
            </div>
            <p className="text-xs font-editorial-serif text-[#585960] leading-relaxed">
              {post.author.bio}
            </p>
          </div>

          {relatedPosts.length > 0 && (
            <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-5">
              <span className="text-xs font-bold uppercase tracking-widest font-editorial-sans text-[#111215] block pb-3 mb-3 border-b border-[#E4E4DC]">
                {t('article.relatedDispatches')}
              </span>
              <div className="space-y-4">
                {relatedPosts.map((rel) => (
                  <Link
                    key={rel.id}
                    to={`/blog/${rel.slug}`}
                    className="block group"
                  >
                    <span className="text-[10px] font-editorial-mono text-[#8E8F96] block">
                      {formatDate(rel.publishedAt)}
                    </span>
                    <h4 className="text-xs font-bold font-editorial-serif text-[#111215] group-hover:text-[#C93B2B] transition-colors leading-snug">
                      {rel.title}
                    </h4>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
        )}
      </div>

      <ImageLightbox
        image={coverLightbox}
        onClose={() => setCoverLightbox(null)}
      />
    </article>
  );
};
