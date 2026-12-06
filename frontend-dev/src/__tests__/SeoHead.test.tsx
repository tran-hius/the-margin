import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SeoHead } from '../components/common/SeoHead';

vi.mock('../context/BlogContext', () => ({
  useBlog: () => ({
    settings: {
      blogName: 'The Margin',
      description: 'Independent digital magazine',
      authorName: 'Editorial Desk',
      authorAvatar: 'https://example.com/avatar.png',
      seo: {
        defaultTitle: 'The Margin',
        defaultDescription: 'Default editorial description',
        ogImage: 'https://example.com/og.png',
      },
    },
  }),
}));

describe('SeoHead', () => {
  it('updates document title and OpenGraph meta tags', () => {
    render(
      <SeoHead
        title="Swiss Grids"
        description="A monograph on typographic order."
        ogType="article"
        canonicalPath="/blog/swiss-grids"
      />,
    );

    expect(document.title).toBe('Swiss Grids — The Margin');
    expect(
      document.head
        .querySelector('meta[property="og:type"]')
        ?.getAttribute('content'),
    ).toBe('article');
    expect(
      document.head
        .querySelector('meta[name="description"]')
        ?.getAttribute('content'),
    ).toBe('A monograph on typographic order.');
  });
});
