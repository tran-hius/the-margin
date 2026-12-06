/**
 * Text helpers shared by search, SEO rendering and OG image generation.
 * Folding is Vietnamese-aware: diacritics are stripped and đ/Đ map to d, so
 * "Kiến trúc" matches "kien truc" and vice versa.
 */
export interface TextSegment {
  text: string;
  match: boolean;
}

export class TextUtil {
  /**
   * Folds a single code point into exactly one UTF-16 code unit so that a
   * folded string keeps index parity with `Array.from(original)`.
   */
  private static foldChar(char: string): string {
    if (char === 'đ' || char === 'Đ') return 'd';
    const stripped = char
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const first = stripped.charAt(0);
    if (!first) return ' ';
    const code = first.charCodeAt(0);
    // Astral or surrogate code units cannot be kept 1:1, use a neutral placeholder.
    if (code >= 0xd800 && code <= 0xdfff) return ' ';
    return first;
  }

  /** Lowercase + remove diacritics (Vietnamese aware). */
  public static fold(text: string): string {
    return Array.from(text.normalize('NFC'), (c) => TextUtil.foldChar(c)).join(
      '',
    );
  }

  /** Splits a free-text query into unique folded terms. */
  public static tokenize(query: string): string[] {
    const folded = TextUtil.fold(query)
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .trim();
    if (!folded) return [];
    const terms = folded.split(/\s+/).filter((t) => t.length > 0);
    return [...new Set(terms)].slice(0, 8);
  }

  /** Converts Markdown into readable plain text (best effort, no HTML). */
  public static markdownToPlain(markdown: string): string {
    return markdown
      .replace(/\r\n?/g, '\n')
      .replace(/^```[^\n]*$/gm, ' ')
      .replace(/^\s*\[\^[^\]]+\]:\s?/gm, ' ')
      .replace(/\[\^[^\]]+\]/g, '')
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/<[^>]+>/g, ' ')
      .replace(/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][^\n]*$/gim, ' ')
      .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
      .replace(/[*_~`|#>$]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  public static truncate(text: string, maxLength: number): string {
    const chars = Array.from(text);
    if (chars.length <= maxLength) return text;
    const slice = chars.slice(0, maxLength).join('');
    const lastSpace = slice.lastIndexOf(' ');
    return `${(lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice).trim()}…`;
  }

  public static estimateReadingMinutes(plainText: string): number {
    const words = plainText.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 220));
  }

  /**
   * Builds a highlighted excerpt of `plain` around the first matching term.
   * Returns segments so clients can render <mark> without trusting HTML.
   */
  public static buildSnippet(
    plain: string,
    terms: string[],
    windowSize = 220,
  ): TextSegment[] {
    const chars = Array.from(plain);
    const folded = chars.map((c) => TextUtil.foldChar(c)).join('');

    let firstHit = -1;
    for (const term of terms) {
      const idx = folded.indexOf(term);
      if (idx !== -1 && (firstHit === -1 || idx < firstHit)) {
        firstHit = idx;
      }
    }

    let start = 0;
    if (firstHit > 60) {
      start = firstHit - 60;
      const space = folded.indexOf(' ', start);
      if (space !== -1 && space < firstHit) start = space + 1;
    }
    let end = Math.min(chars.length, start + windowSize);
    if (end < chars.length) {
      const space = folded.lastIndexOf(' ', end);
      if (space > start + windowSize * 0.6) end = space;
    }

    const segments = TextUtil.highlight(
      chars.slice(start, end),
      folded.slice(start, end),
      terms,
    );
    if (start > 0) segments.unshift({ text: '…', match: false });
    if (end < chars.length) segments.push({ text: '…', match: false });
    return segments;
  }

  /** Highlights every term occurrence in a full (short) text such as a title. */
  public static highlightText(text: string, terms: string[]): TextSegment[] {
    const chars = Array.from(text);
    const folded = chars.map((c) => TextUtil.foldChar(c)).join('');
    return TextUtil.highlight(chars, folded, terms);
  }

  private static highlight(
    chars: string[],
    folded: string,
    terms: string[],
  ): TextSegment[] {
    const marks = new Array<boolean>(chars.length).fill(false);
    for (const term of terms) {
      if (!term) continue;
      let idx = folded.indexOf(term);
      while (idx !== -1) {
        for (let i = idx; i < idx + term.length && i < marks.length; i++) {
          marks[i] = true;
        }
        idx = folded.indexOf(term, idx + term.length);
      }
    }

    const segments: TextSegment[] = [];
    for (let i = 0; i < chars.length; i++) {
      const last = segments[segments.length - 1];
      if (last && last.match === marks[i]) {
        last.text += chars[i];
      } else {
        segments.push({ text: chars[i] ?? '', match: marks[i] ?? false });
      }
    }
    return segments;
  }

  public static escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
