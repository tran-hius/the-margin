import React, { useMemo, useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import 'katex/dist/katex.min.css';
import 'highlight.js/styles/github-dark.css';
import {
  Check,
  Copy,
  Info,
  Lightbulb,
  AlertTriangle,
  AlertOctagon,
  Flame,
} from 'lucide-react';
import { MermaidBlock } from './MermaidBlock';
import {
  ImageLightbox,
  LightboxHintBadge,
  type LightboxImage,
} from './ImageLightbox';
import { responsiveSource } from '../../lib/cloudinary';
import type { FontScale, LineSpacing } from '../public/ReadingControls';

export interface ArticleContentProps {
  content: string;
  enableDropCap?: boolean;
  variant?: 'article' | 'comment';
  fontScale?: FontScale;
  lineSpacing?: LineSpacing;
}

function extractTextFromChildren(children: React.ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map(extractTextFromChildren).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(children)) {
    return extractTextFromChildren(children.props.children);
  }
  return '';
}

export function slugifyHeading(text: string): string {
  return text
    .replace(/[`*_~]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-');
}

interface ParsedSidenotes {
  cleanedMarkdown: string;
  notes: Map<string, { num: number; text: string }>;
}

/**
 * Extracts markdown footnote definitions (`[^id]: text`) and replaces inline
 * `[^id]` references with custom links `#sidenote-id` so we can render
 * Edward Tufte-style margin sidenotes on desktop and inline popovers on mobile.
 */
function parseSidenotes(markdown: string): ParsedSidenotes {
  const rawDefs = new Map<string, string>();
  const lines = markdown.split('\n');
  const keptLines: string[] = [];
  let inFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      keptLines.push(line);
      continue;
    }
    if (!inFence) {
      const defMatch = /^\[\^([a-zA-Z0-9_-]+)\]:\s*(.+)$/.exec(line);
      if (defMatch) {
        rawDefs.set(defMatch[1], defMatch[2].trim());
        continue;
      }
    }
    keptLines.push(line);
  }

  if (rawDefs.size === 0) {
    return { cleanedMarkdown: markdown, notes: new Map() };
  }

  const notes = new Map<string, { num: number; text: string }>();
  let counter = 0;

  const cleanedMarkdown = keptLines
    .join('\n')
    .replace(/\[\^([a-zA-Z0-9_-]+)\]/g, (match, id: string) => {
      const text = rawDefs.get(id);
      if (!text) return match;
      let entry = notes.get(id);
      if (!entry) {
        counter += 1;
        entry = { num: counter, text };
        notes.set(id, entry);
      }
      return `[${entry.num}](#sidenote-${id})`;
    });

  return { cleanedMarkdown, notes };
}

type CalloutKind = 'NOTE' | 'TIP' | 'WARNING' | 'IMPORTANT' | 'CAUTION';

const CALLOUT_STYLES: Record<
  CalloutKind,
  {
    label: string;
    border: string;
    bg: string;
    titleColor: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  NOTE: {
    label: 'Note',
    border: 'border-l-[#2563EB]',
    bg: 'bg-[#EFF6FF]/70',
    titleColor: 'text-[#1D4ED8]',
    Icon: Info,
  },
  TIP: {
    label: 'Tip',
    border: 'border-l-emerald-600',
    bg: 'bg-emerald-50/70',
    titleColor: 'text-emerald-800',
    Icon: Lightbulb,
  },
  IMPORTANT: {
    label: 'Important',
    border: 'border-l-violet-600',
    bg: 'bg-violet-50/70',
    titleColor: 'text-violet-800',
    Icon: Flame,
  },
  WARNING: {
    label: 'Warning',
    border: 'border-l-amber-600',
    bg: 'bg-amber-50/70',
    titleColor: 'text-amber-800',
    Icon: AlertTriangle,
  },
  CAUTION: {
    label: 'Caution',
    border: 'border-l-[#C93B2B]',
    bg: 'bg-[#FDF2F0]/80',
    titleColor: 'text-[#C93B2B]',
    Icon: AlertOctagon,
  },
};

function detectCallout(children: React.ReactNode): {
  kind: CalloutKind;
  body: React.ReactNode;
} | null {
  const fullText = extractTextFromChildren(children).trim();
  const match = /^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*/i.exec(fullText);
  if (!match) return null;
  const kind = match[1].toUpperCase() as CalloutKind;

  const stripMarker = (node: React.ReactNode): React.ReactNode => {
    if (typeof node === 'string') {
      return node.replace(
        /^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*/i,
        '',
      );
    }
    if (Array.isArray(node)) {
      let stripped = false;
      return node.map((child, i) => {
        if (stripped) return child;
        const text = extractTextFromChildren(child);
        if (/^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]/i.test(text.trim())) {
          stripped = true;
          return <React.Fragment key={i}>{stripMarker(child)}</React.Fragment>;
        }
        return child;
      });
    }
    if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
      return React.cloneElement(node, {
        children: stripMarker(node.props.children),
      });
    }
    return node;
  };

  return { kind, body: stripMarker(children) };
}

interface SidenoteInlineProps {
  num: number;
  text: string;
}

const SidenoteInline: React.FC<SidenoteInlineProps> = ({ num, text }) => {
  const [open, setOpen] = useState(false);

  return (
    <span className="sidenote-wrapper inline">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center justify-center align-super text-[10px] font-editorial-mono font-bold text-[#C93B2B] hover:underline px-0.5 cursor-pointer"
        aria-expanded={open}
        title={text}
      >
        [{num}]
      </button>
      <span
        className={`sidenote-body ${open ? 'block' : 'hidden'} my-2 px-3 py-2 border-l-2 border-[#C93B2B] bg-[#F4F4EE] text-xs font-editorial-sans text-[#585960] leading-relaxed not-italic`}
      >
        <span className="font-editorial-mono font-bold text-[#C93B2B] mr-1.5">
          {num}.
        </span>
        {text}
      </span>
    </span>
  );
};

interface CodeBlockProps {
  language: string;
  codeText: string;
  className?: string;
  children: React.ReactNode;
}

const EditorialCodeBlock: React.FC<CodeBlockProps> = ({
  language,
  codeText,
  className,
  children,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard.writeText(codeText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-8 border border-[#E4E4DC] bg-[#111215] text-[#E5E5DE] rounded-sm overflow-hidden text-sm shadow-xs">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#27282D] bg-[#181A1F] text-xs font-editorial-mono text-[#8E8F96]">
        <span className="uppercase tracking-wider">{language || 'text'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
          title="Copy code"
        >
          {copied ? (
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
      <pre className="p-4 sm:p-5 overflow-x-auto font-editorial-mono leading-relaxed text-xs sm:text-[13px] text-[#F3F4F6] m-0 bg-[#111215]">
        <code className={`${className || ''} !bg-transparent !p-0`}>
          {children}
        </code>
      </pre>
    </div>
  );
};

const FONT_SCALE_CLASS: Record<FontScale, string> = {
  sm: 'text-base sm:text-[17px]',
  md: 'text-lg sm:text-[19px]',
  lg: 'text-xl sm:text-[21px]',
};

const LINE_SPACING_CLASS: Record<LineSpacing, string> = {
  compact: 'leading-[1.6]',
  comfortable: 'leading-[1.8]',
  relaxed: 'leading-[2.05]',
};

export const ArticleContent: React.FC<ArticleContentProps> = ({
  content,
  enableDropCap = true,
  variant = 'article',
  fontScale = 'md',
  lineSpacing = 'comfortable',
}) => {
  const isComment = variant === 'comment';
  const [lightboxImage, setLightboxImage] = useState<LightboxImage | null>(
    null,
  );

  const { cleanedMarkdown, notes } = useMemo(
    () =>
      isComment
        ? { cleanedMarkdown: content, notes: new Map() }
        : parseSidenotes(content),
    [content, isComment],
  );

  const bodyTypography = `${FONT_SCALE_CLASS[fontScale]} ${LINE_SPACING_CLASS[lineSpacing]}`;

  const markdownComponents: Components = {
    p: ({ children }) => {
      if (isComment) {
        return (
          <p className="text-sm font-editorial-serif text-[#27282D] leading-relaxed mb-2 last:mb-0">
            {children}
          </p>
        );
      }

      return (
        <p
          className={`text-[#27282D] ${bodyTypography} mb-6 font-editorial-serif tracking-normal`}
        >
          {children}
        </p>
      );
    },

    h1: ({ children }) => {
      const slugId = slugifyHeading(extractTextFromChildren(children));
      return (
        <h1
          id={slugId}
          className="text-2xl sm:text-4xl font-bold font-editorial-serif text-[#111215] mt-12 mb-6 pt-6 border-t border-[#111215] scroll-mt-24"
        >
          {children}
        </h1>
      );
    },

    h2: ({ children }) => {
      const slugId = slugifyHeading(extractTextFromChildren(children));
      return (
        <h2
          id={slugId}
          className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215] mt-12 mb-5 pt-6 border-t border-[#E4E4DC] scroll-mt-24"
        >
          {children}
        </h2>
      );
    },

    h3: ({ children }) => {
      const slugId = slugifyHeading(extractTextFromChildren(children));
      return (
        <h3
          id={slugId}
          className="text-xl sm:text-2xl font-bold font-editorial-serif text-[#111215] mt-10 mb-4 pt-4 border-t border-[#EDEDE6] scroll-mt-24"
        >
          {children}
        </h3>
      );
    },

    h4: ({ children }) => {
      const slugId = slugifyHeading(extractTextFromChildren(children));
      return (
        <h4
          id={slugId}
          className="text-lg sm:text-xl font-bold font-editorial-serif text-[#111215] mt-8 mb-3 scroll-mt-24"
        >
          {children}
        </h4>
      );
    },

    strong: ({ children }) => (
      <strong className="font-semibold text-[#111215]">{children}</strong>
    ),

    em: ({ children }) => <em className="italic">{children}</em>,

    a: ({ href, children }) => {
      if (href?.startsWith('#sidenote-')) {
        const noteId = href.replace('#sidenote-', '');
        const note = notes.get(noteId);
        if (note) {
          return <SidenoteInline num={note.num} text={note.text} />;
        }
      }

      const isExternal = href?.startsWith('http');
      const rel = isComment
        ? 'nofollow ugc noopener noreferrer'
        : isExternal
          ? 'noopener noreferrer'
          : undefined;

      return (
        <a
          href={href}
          target={isExternal ? '_blank' : undefined}
          rel={rel}
          className="text-[#C93B2B] underline underline-offset-4 decoration-[#C93B2B]/40 hover:decoration-[#C93B2B] transition-colors"
        >
          {children}
        </a>
      );
    },

    blockquote: ({ children }) => {
      const callout = !isComment ? detectCallout(children) : null;
      if (callout) {
        const cfg = CALLOUT_STYLES[callout.kind];
        const Icon = cfg.Icon;
        return (
          <aside
            className={`my-8 border border-[#E4E4DC] border-l-4 ${cfg.border} ${cfg.bg} p-5 space-y-2`}
          >
            <div
              className={`flex items-center gap-2 text-xs font-editorial-mono font-bold uppercase tracking-wider ${cfg.titleColor}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{cfg.label}</span>
            </div>
            <div className="text-sm sm:text-base font-editorial-serif text-[#27282D] leading-relaxed [&>p]:mb-2 [&>p:last-child]:mb-0">
              {callout.body}
            </div>
          </aside>
        );
      }

      return (
        <blockquote className="my-8 border-l-2 border-[#C93B2B] pl-6 sm:pl-8 py-2 italic font-editorial-serif text-xl sm:text-2xl text-[#111215] leading-relaxed bg-[#F4F4EE]/40 [&>p]:mb-2 [&>p:last-child]:mb-0">
          {children}
        </blockquote>
      );
    },

    ul: ({ children }) => (
      <ul
        className={`my-6 pl-6 space-y-2 text-[#27282D] ${bodyTypography} font-editorial-serif list-disc marker:text-[#C93B2B]`}
      >
        {children}
      </ul>
    ),

    ol: ({ children }) => (
      <ol
        className={`my-6 pl-6 space-y-2 text-[#27282D] ${bodyTypography} font-editorial-serif list-decimal marker:text-[#C93B2B] marker:font-editorial-mono marker:text-sm marker:font-semibold`}
      >
        {children}
      </ol>
    ),

    li: ({ children }) => <li className="pl-1">{children}</li>,

    hr: () => <hr className="my-10 border-t border-[#E4E4DC]" />,

    img: ({ src, alt }) => {
      if (isComment || !src) return null;
      const imgProps = responsiveSource(src);
      return (
        <figure className="my-8 border border-[#E4E4DC] bg-[#FFFFFF] overflow-hidden">
          <button
            type="button"
            onClick={() =>
              setLightboxImage({
                src,
                alt: alt || '',
                caption: alt || undefined,
              })
            }
            className="group/img relative block w-full text-left cursor-zoom-in"
          >
            <img
              {...imgProps}
              alt={alt || ''}
              loading="lazy"
              className="w-full object-cover max-h-[520px]"
            />
            <LightboxHintBadge />
          </button>
          {alt && (
            <figcaption className="p-2.5 text-xs font-editorial-mono text-[#8E8F96] border-t border-[#E4E4DC] bg-[#FFFFFF]">
              {alt}
            </figcaption>
          )}
        </figure>
      );
    },

    table: ({ children }) => (
      <div className="my-8 overflow-x-auto border border-[#E4E4DC]">
        <table className="w-full text-left border-collapse text-sm font-editorial-sans">
          {children}
        </table>
      </div>
    ),

    thead: ({ children }) => (
      <thead className="bg-[#F4F4EE] border-b border-[#E4E4DC] text-xs font-editorial-mono uppercase tracking-wider text-[#111215]">
        {children}
      </thead>
    ),

    th: ({ children }) => (
      <th className="py-3 px-4 font-semibold border-r last:border-r-0 border-[#E4E4DC]">
        {children}
      </th>
    ),

    td: ({ children }) => (
      <td className="py-3 px-4 border-t border-r last:border-r-0 border-[#E4E4DC] text-[#27282D]">
        {children}
      </td>
    ),

    pre: ({ children }) => <>{children}</>,

    code: ({ className, children, node }) => {
      const rawCode = extractTextFromChildren(children).replace(/\n$/, '');
      const languageMatch = /language-([\w-]+)/.exec(className || '');
      const isMultiLine =
        rawCode.includes('\n') ||
        Boolean(languageMatch) ||
        Boolean(
          node?.position &&
            node.position.start.line !== node.position.end.line,
        );

      if (isMultiLine) {
        const lang = languageMatch?.[1]?.toLowerCase() || 'text';
        if (!isComment && lang === 'mermaid') {
          return <MermaidBlock chart={rawCode} />;
        }
        return (
          <EditorialCodeBlock
            language={lang}
            codeText={rawCode}
            className={className}
          >
            {children}
          </EditorialCodeBlock>
        );
      }

      return (
        <code className="px-1.5 py-0.5 mx-0.5 rounded-[3px] font-editorial-mono text-[0.85em] bg-[#F4F4EE] text-[#C93B2B] border border-[#E4E4DC] font-medium break-words">
          {rawCode}
        </code>
      );
    },
  };

  const dropCapClasses =
    !isComment && enableDropCap
      ? '[&>p:first-of-type]:first-letter:float-left [&>p:first-of-type]:first-letter:text-5xl sm:[&>p:first-of-type]:first-letter:text-6xl [&>p:first-of-type]:first-letter:pr-3 [&>p:first-of-type]:first-letter:font-editorial-serif [&>p:first-of-type]:first-letter:font-bold [&>p:first-of-type]:first-letter:text-[#111215] [&>p:first-of-type]:first-letter:leading-none'
      : '';

  const noteEntries = Array.from(notes.values());

  return (
    <div className={`article-body max-w-none ${dropCapClasses}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeHighlight]}
        components={markdownComponents}
      >
        {cleanedMarkdown}
      </ReactMarkdown>

      {!isComment && noteEntries.length > 0 && (
        <aside className="mt-10 pt-6 border-t border-[#E4E4DC] space-y-2.5">
          <h4 className="text-[11px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] font-bold">
            Margin Notes
          </h4>
          <ol className="space-y-2 text-xs font-editorial-sans text-[#585960]">
            {noteEntries.map((note) => (
              <li key={note.num} className="flex gap-2 leading-relaxed">
                <span className="font-editorial-mono font-bold text-[#C93B2B] shrink-0">
                  [{note.num}]
                </span>
                <span>{note.text}</span>
              </li>
            ))}
          </ol>
        </aside>
      )}

      <ImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
