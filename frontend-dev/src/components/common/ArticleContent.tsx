import React, { useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import 'katex/dist/katex.min.css';
import 'highlight.js/styles/github-dark.css';
import { Check, Copy } from 'lucide-react';

export interface ArticleContentProps {
  content: string;
  enableDropCap?: boolean;
  variant?: 'article' | 'comment';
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

export const ArticleContent: React.FC<ArticleContentProps> = ({
  content,
  enableDropCap = true,
  variant = 'article',
}) => {
  const isComment = variant === 'comment';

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
        <p className="text-[#27282D] text-lg sm:text-[19px] leading-[1.8] mb-6 font-editorial-serif tracking-normal">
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

    blockquote: ({ children }) => (
      <blockquote className="my-8 border-l-2 border-[#C93B2B] pl-6 sm:pl-8 py-2 italic font-editorial-serif text-xl sm:text-2xl text-[#111215] leading-relaxed bg-[#F4F4EE]/40 [&>p]:mb-2 [&>p:last-child]:mb-0">
        {children}
      </blockquote>
    ),

    ul: ({ children }) => (
      <ul className="my-6 pl-6 space-y-2 text-[#27282D] text-lg sm:text-[19px] font-editorial-serif leading-[1.75] list-disc marker:text-[#C93B2B]">
        {children}
      </ul>
    ),

    ol: ({ children }) => (
      <ol className="my-6 pl-6 space-y-2 text-[#27282D] text-lg sm:text-[19px] font-editorial-serif leading-[1.75] list-decimal marker:text-[#C93B2B] marker:font-editorial-mono marker:text-sm marker:font-semibold">
        {children}
      </ol>
    ),

    li: ({ children }) => <li className="pl-1">{children}</li>,

    hr: () => <hr className="my-10 border-t border-[#E4E4DC]" />,

    img: ({ src, alt }) => {
      if (isComment) {
        return null;
      }
      return (
        <figure className="my-8 border border-[#E4E4DC] bg-[#FFFFFF] overflow-hidden">
          <img
            src={src}
            alt={alt || ''}
            className="w-full object-cover max-h-[520px]"
          />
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
        const lang = languageMatch?.[1] || 'text';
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

      // Inline <code> styling (Editorial / Notion style)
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

  return (
    <div className={`article-body max-w-none ${dropCapClasses}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeHighlight]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
