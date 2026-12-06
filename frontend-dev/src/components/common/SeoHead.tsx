import React, { useEffect } from 'react';
import { useBlog } from '../../context/BlogContext';

export interface SeoHeadProps {
  title?: string;
  description?: string;
  ogImage?: string;
  ogSlug?: string;
  ogType?: 'website' | 'article';
  canonicalPath?: string;
  publishedTime?: string;
  authorName?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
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

function upsertLink(
  rel: string,
  href: string,
  extra?: Record<string, string>,
): void {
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
  ogSlug,
  ogType = 'website',
  canonicalPath,
  publishedTime,
  authorName,
  jsonLd,
}) => {
  const { settings } = useBlog();
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const resolvedTitle = title
      ? `${title} — ${settings.blogName}`
      : settings.seo.defaultTitle || settings.blogName;
    const resolvedDescription =
      description || settings.seo.defaultDescription || settings.description;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const resolvedImage =
      ogImage ||
      (ogSlug ? `${origin}/api/v1/og/${encodeURIComponent(ogSlug)}.png` : '') ||
      settings.seo.ogImage ||
      settings.authorAvatar;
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

    const scriptSelector = 'script[type="application/ld+json"][data-margin-seo="true"]';
    const existingScript =
      document.head.querySelector<HTMLScriptElement>(scriptSelector);

    if (serializedJsonLd) {
      const script = existingScript || document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-margin-seo', 'true');
      script.textContent = serializedJsonLd;
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [
    title,
    description,
    ogImage,
    ogSlug,
    ogType,
    canonicalPath,
    publishedTime,
    authorName,
    serializedJsonLd,
    settings,
  ]);

  return null;
};
