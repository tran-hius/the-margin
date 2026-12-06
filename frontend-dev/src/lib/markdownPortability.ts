import JSZip from 'jszip';
import type { Post } from '../types/blog';

export interface ParsedMarkdownPost {
  title?: string;
  slug?: string;
  subtitle?: string;
  coverImage?: string;
  tags?: string[];
  seriesName?: string;
  content: string;
}

/**
 * Parses a Markdown file with optional YAML Frontmatter (`--- ... ---`).
 */
export function parseMarkdownWithFrontmatter(raw: string): ParsedMarkdownPost {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);
  if (!match) {
    return { content: normalized.trim() };
  }

  const frontmatter = match[1];
  const body = match[2].trim();
  const result: ParsedMarkdownPost = { content: body };

  for (const line of frontmatter.split('\n')) {
    const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line.trim());
    if (!kv) continue;
    const key = kv[1].toLowerCase();
    const rawVal = kv[2].trim().replace(/^["']|["']$/g, '');
    if (!rawVal) continue;

    if (key === 'title') result.title = rawVal;
    else if (key === 'slug') result.slug = rawVal;
    else if (key === 'subtitle' || key === 'excerpt' || key === 'description') {
      result.subtitle = rawVal;
    } else if (key === 'coverimage' || key === 'cover' || key === 'image') {
      result.coverImage = rawVal;
    } else if (key === 'series' || key === 'seriesname') {
      result.seriesName = rawVal;
    } else if (key === 'tags') {
      const cleaned = rawVal.replace(/^\[|\]$/g, '');
      result.tags = cleaned
        .split(',')
        .map((t) => t.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    }
  }

  return result;
}

export function serializePostToMarkdown(post: {
  title: string;
  slug: string;
  subtitle?: string;
  coverImage?: string;
  status?: string;
  publishedAt?: string;
  tags?: string[];
  seriesName?: string;
  content: string;
}): string {
  const safe = (v: string) => `"${v.replace(/"/g, '\\"')}"`;
  const lines = [
    '---',
    `title: ${safe(post.title)}`,
    `slug: ${safe(post.slug)}`,
  ];
  if (post.subtitle) lines.push(`subtitle: ${safe(post.subtitle)}`);
  if (post.status) lines.push(`status: ${post.status}`);
  if (post.publishedAt) lines.push(`publishedAt: ${post.publishedAt}`);
  if (post.coverImage) lines.push(`coverImage: ${safe(post.coverImage)}`);
  if (post.seriesName) lines.push(`seriesName: ${safe(post.seriesName)}`);
  if (post.tags && post.tags.length > 0) {
    lines.push(`tags: [${post.tags.map(safe).join(', ')}]`);
  }
  lines.push('---', '', post.content);
  return lines.join('\n');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function downloadSinglePostMarkdown(post: {
  title: string;
  slug: string;
  subtitle?: string;
  coverImage?: string;
  status?: string;
  publishedAt?: string;
  tags?: string[];
  seriesName?: string;
  content: string;
}): void {
  const md = serializePostToMarkdown(post);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${post.slug || 'draft'}.md`);
}

export async function exportBlogArchiveZip(posts: Post[]): Promise<void> {
  const zip = new JSZip();
  const folder = zip.folder('posts');

  posts.forEach((post) => {
    const filename = `${post.slug || post.id}.md`;
    const md = serializePostToMarkdown({
      title: post.title,
      slug: post.slug,
      subtitle: post.subtitle,
      coverImage: post.coverImage,
      status: post.status,
      publishedAt: post.publishedAt,
      tags: post.tags,
      seriesName: post.seriesName,
      content: post.content,
    });
    folder?.file(filename, md);
  });

  zip.file(
    'manifest.json',
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        totalPosts: posts.length,
        posts: posts.map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          status: p.status,
          publishedAt: p.publishedAt,
          tags: p.tags,
        })),
      },
      null,
      2,
    ),
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `the-margin-export-${dateTag}.zip`);
}
