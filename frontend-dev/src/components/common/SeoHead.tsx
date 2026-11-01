import React, { useEffect } from 'react';
import { useBlog } from '../../context/BlogContext';

export interface SeoHeadProps {
  title?: string;
  description?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  canonicalPath?: string;
  publishedTime?: string;
  authorName?: string;
}

function upsertMeta(
  attrName: 'name' | 'property',
  attrValue: string,
  content: string,
): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attrName}="${attrValue}"]`,
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, extra?: Record<string, string>): void {
  if (typeof document === 'undefined') return;
  const selector = extra?.type
    ? `link[rel="${rel}"][type="${extra.type}"]`
    : `link[rel="${rel}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (extra) {
      for (const [k, v] of Object.entries(extra)) {
        el.setAttribute(k, v);
      }
    }
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export const SeoHead: React.FC<SeoHeadProps> = ({
  title,
  description,
  ogImage,
  ogType = 'website',
  canonicalPath,
  publishedTime,
  authorName,
}) => {
  const { settings } = useBlog();

  useEffect(() => {
    const resolvedTitle = title
      ? `${title} — ${settings.blogName}`
      : settings.seo.defaultTitle || settings.blogName;
    const resolvedDescription =
      description || settings.seo.defaultDescription || settings.description;
    const resolvedImage = ogImage || settings.seo.ogImage || settings.authorAvatar;
    const origin =
      typeof window !== 'undefined' ? window.location.origin : '';
    const resolvedUrl = canonicalPath
      ? `${origin}${canonicalPath}`
      : typeof window !== 'undefined'
        ? window.location.href
        : '';

    document.title = resolvedTitle;

    upsertMeta('name', 'description', resolvedDescription);
    upsertMeta('property', 'og:title', resolvedTitle);
    upsertMeta('property', 'og:description', resolvedDescription);
    upsertMeta('property', 'og:type', ogType);
    if (resolvedImage) {
      upsertMeta('property', 'og:image', resolvedImage);
    }
    if (resolvedUrl) {
      upsertMeta('property', 'og:url', resolvedUrl);
      upsertLink('canonical', resolvedUrl);
    }
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', resolvedTitle);
    upsertMeta('name', 'twitter:description', resolvedDescription);
    if (resolvedImage) {
      upsertMeta('name', 'twitter:image', resolvedImage);
    }
    if (publishedTime) {
      upsertMeta('property', 'article:published_time', publishedTime);
    }
    if (authorName || settings.authorName) {
      upsertMeta('name', 'author', authorName || settings.authorName);
    }

    upsertLink('alternate', `${origin}/rss.xml`, {
      type: 'application/rss+xml',
      title: `${settings.blogName} RSS Feed`,
    });
  }, [
    title,
    description,
    ogImage,
    ogType,
    canonicalPath,
    publishedTime,
    authorName,
    settings,
  ]);

  return null;
};
