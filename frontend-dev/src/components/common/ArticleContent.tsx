import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface ArticleContentProps {
  content: string;
  enableDropCap?: boolean;
}

export const ArticleContent: React.FC<ArticleContentProps> = ({ content, enableDropCap = true }) => {
  const [copiedCodeIndex, setCopiedCodeIndex] = useState<number | null>(null);

  const handleCopyCode = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedCodeIndex(index);
    setTimeout(() => {
      setCopiedCodeIndex(null);
    }, 2000);
  };

  // Parse markdown-like blocks
  const parseContent = (text: string) => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let currentParagraph: string[] = [];
    let currentCodeBlock: { language: string; lines: string[] } | null = null;
    let currentList: { type: 'ul' | 'ol'; items: string[] } | null = null;
    let currentBlockquote: string[] = [];
    let codeBlockCount = 0;
    let isFirstParagraph = true;

    const flushParagraph = () => {
      if (currentParagraph.length > 0) {
        const pText = currentParagraph.join(' ').trim();
        if (pText) {
          const isDrop = isFirstParagraph && enableDropCap && pText.length > 30;
          elements.push(
            <p
              key={`p-${elements.length}`}
              className={`text-[#27282D] text-lg sm:text-[19px] leading-[1.8] mb-6 font-editorial-serif tracking-normal ${
                isDrop
                  ? 'first-letter:float-left first-letter:text-5xl sm:first-letter:text-6xl first-letter:pr-3 first-letter:font-editorial-serif first-letter:font-bold first-letter:text-[#111215] first-letter:leading-none'
                  : ''
              }`}
            >
              {formatInlineStyles(pText)}
            </p>
          );
          if (isFirstParagraph) isFirstParagraph = false;
        }
        currentParagraph = [];
      }
    };

    const flushCodeBlock = () => {
      if (currentCodeBlock) {
        const codeText = currentCodeBlock.lines.join('\n');
        const currentIndex = codeBlockCount++;
        const lang = currentCodeBlock.language || 'text';
        elements.push(
          <div
            key={`code-${elements.length}`}
            className="my-8 border border-[#E4E4DC] bg-[#111215] text-[#E5E5DE] overflow-hidden text-sm"
          >
            <div className="flex items-center justify-between px-4 py-2 border-b border-[#27282D] bg-[#181A1F] text-xs font-editorial-mono text-[#8E8F96]">
              <span className="uppercase tracking-wider">{lang}</span>
              <button
                type="button"
                onClick={() => handleCopyCode(codeText, currentIndex)}
                className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                title="Copy code"
              >
                {copiedCodeIndex === currentIndex ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 sm:p-5 overflow-x-auto font-editorial-mono leading-relaxed text-xs sm:text-[13px] text-[#F3F4F6]">
              <code>{codeText}</code>
            </pre>
          </div>
        );
        currentCodeBlock = null;
      }
    };

    const flushList = () => {
      if (currentList) {
        const ListTag = currentList.type;
        elements.push(
          <ListTag
            key={`list-${elements.length}`}
            className={`my-6 pl-6 space-y-2 text-[#27282D] text-lg sm:text-[19px] font-editorial-serif leading-[1.75] ${
              currentList.type === 'ol' ? 'list-decimal' : 'list-disc marker:text-[#C93B2B]'
            }`}
          >
            {currentList.items.map((item, idx) => (
              <li key={idx}>{formatInlineStyles(item)}</li>
            ))}
          </ListTag>
        );
        currentList = null;
      }
    };

    const flushBlockquote = () => {
      if (currentBlockquote.length > 0) {
        const quoteText = currentBlockquote.join('\n');
        elements.push(
          <blockquote
            key={`quote-${elements.length}`}
            className="my-8 border-l-2 border-[#C93B2B] pl-6 sm:pl-8 py-2 italic font-editorial-serif text-xl sm:text-2xl text-[#111215] leading-relaxed bg-[#F4F4EE]/40"
          >
            {quoteText.split('\n').map((line, idx) => (
              <p key={idx} className={idx > 0 ? 'mt-2 text-base not-italic text-[#585960] font-editorial-sans' : ''}>
                {formatInlineStyles(line)}
              </p>
            ))}
          </blockquote>
        );
        currentBlockquote = [];
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Code fence toggles
      if (line.startsWith('```')) {
        if (currentCodeBlock) {
          flushCodeBlock();
        } else {
          flushParagraph();
          flushList();
          flushBlockquote();
          const language = line.slice(3).trim();
          currentCodeBlock = { language, lines: [] };
        }
        continue;
      }

      if (currentCodeBlock) {
        currentCodeBlock.lines.push(line);
        continue;
      }

      // Headings
      if (line.startsWith('### ')) {
        flushParagraph();
        flushList();
        flushBlockquote();
        const headingText = line.replace('### ', '').trim();
        const slugId = headingText.toLowerCase().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-');
        elements.push(
          <h3
            key={`h3-${elements.length}`}
            id={slugId}
            className="text-xl sm:text-2xl font-bold font-editorial-serif text-[#111215] mt-10 mb-4 pt-4 border-t border-[#EDEDE6] scroll-mt-24"
          >
            {headingText}
          </h3>
        );
        continue;
      }

      if (line.startsWith('## ')) {
        flushParagraph();
        flushList();
        flushBlockquote();
        const headingText = line.replace('## ', '').trim();
        const slugId = headingText.toLowerCase().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-');
        elements.push(
          <h2
            key={`h2-${elements.length}`}
            id={slugId}
            className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215] mt-12 mb-5 pt-6 border-t border-[#E4E4DC] scroll-mt-24"
          >
            {headingText}
          </h2>
        );
        continue;
      }

      // Blockquotes
      if (line.startsWith('> ')) {
        flushParagraph();
        flushList();
        currentBlockquote.push(line.replace('> ', ''));
        continue;
      }

      // Bullet lists
      if (line.startsWith('* ') || line.startsWith('- ')) {
        flushParagraph();
        flushBlockquote();
        if (!currentList || currentList.type !== 'ul') {
          flushList();
          currentList = { type: 'ul', items: [] };
        }
        currentList.items.push(line.slice(2));
        continue;
      }

      // Numbered lists
      const numberedMatch = line.match(/^\d+\.\s+(.*)/);
      if (numberedMatch) {
        flushParagraph();
        flushBlockquote();
        if (!currentList || currentList.type !== 'ol') {
          flushList();
          currentList = { type: 'ol', items: [] };
        }
        currentList.items.push(numberedMatch[1]);
        continue;
      }

      // Empty lines flush paragraphs and lists
      if (line.trim() === '') {
        flushParagraph();
        flushList();
        flushBlockquote();
        continue;
      }

      // Normal prose line
      currentParagraph.push(line);
    }

    // Flush remaining
    flushParagraph();
    flushCodeBlock();
    flushList();
    flushBlockquote();

    return elements;
  };

  // Quick inline styles: bold, italic, inline code, links
  const formatInlineStyles = (text: string): React.ReactNode => {
    // Regex splits for inline elements: `code`, **bold**, *italic*, [link](url)
    const parts: React.ReactNode[] = [];
    let remaining = text;
    let keyIdx = 0;

    while (remaining.length > 0) {
      // Inline Code: `...`
      const codeMatch = remaining.match(/^(.*?)`([^`]+)`(.*)$/s);
      // Bold: **...**
      const boldMatch = remaining.match(/^(.*?)\*\*([^*]+)\*\*(.*)$/s);
      // Italic: *...*
      const italicMatch = remaining.match(/^(.*?)\*([^*]+)\*(.*)$/s);

      // Find the earliest match
      const candidates: { type: string; match: RegExpMatchArray; index: number }[] = [];
      if (codeMatch && codeMatch[1] !== undefined) candidates.push({ type: 'code', match: codeMatch, index: codeMatch[1].length });
      if (boldMatch && boldMatch[1] !== undefined) candidates.push({ type: 'bold', match: boldMatch, index: boldMatch[1].length });
      if (italicMatch && italicMatch[1] !== undefined) candidates.push({ type: 'italic', match: italicMatch, index: italicMatch[1].length });

      if (candidates.length === 0) {
        parts.push(remaining);
        break;
      }

      candidates.sort((a, b) => a.index - b.index);
      const earliest = candidates[0];

      if (earliest.type === 'code') {
        const [, before, content, after] = earliest.match;
        if (before) parts.push(before);
        parts.push(
          <code key={`code-${keyIdx++}`} className="px-1.5 py-0.5 font-editorial-mono text-[0.88em] bg-[#F4F4EE] border border-[#E4E4DC] text-[#111215]">
            {content}
          </code>
        );
        remaining = after;
      } else if (earliest.type === 'bold') {
        const [, before, content, after] = earliest.match;
        if (before) parts.push(before);
        parts.push(
          <strong key={`b-${keyIdx++}`} className="font-semibold text-[#111215]">
            {content}
          </strong>
        );
        remaining = after;
      } else if (earliest.type === 'italic') {
        const [, before, content, after] = earliest.match;
        if (before) parts.push(before);
        parts.push(
          <em key={`i-${keyIdx++}`} className="italic">
            {content}
          </em>
        );
        remaining = after;
      }
    }

    return parts;
  };

  return <div className="article-body max-w-none">{parseContent(content)}</div>;
};
