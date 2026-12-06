import React, { useMemo } from 'react';
import { CheckCircle2, AlertCircle, Gauge } from 'lucide-react';

interface SeoInspectorPanelProps {
  title: string;
  metaTitle: string;
  metaDescription: string;
  subtitle: string;
  coverImage: string;
  coverCaption: string;
  content: string;
}

interface SeoCheck {
  id: string;
  label: string;
  passed: boolean;
  hint: string;
  weight: number;
}

export const SeoInspectorPanel: React.FC<SeoInspectorPanelProps> = ({
  title,
  metaTitle,
  metaDescription,
  subtitle,
  coverImage,
  coverCaption,
  content,
}) => {
  const analysis = useMemo(() => {
    const effectiveTitle = (metaTitle || title).trim();
    const effectiveDesc = (metaDescription || subtitle).trim();
    const words = content
      .replace(/```[\s\S]*?```/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    const readingMinutes = Math.max(1, Math.ceil(words / 220));
    const hasHeadings = /^#{2,3}\s+.+/m.test(content);

    const checks: SeoCheck[] = [
      {
        id: 'meta-title',
        label: `Meta Title (${effectiveTitle.length}/60 chars)`,
        passed: effectiveTitle.length >= 25 && effectiveTitle.length <= 65,
        hint: 'Ideal length is 25–65 characters.',
        weight: 25,
      },
      {
        id: 'meta-desc',
        label: `Meta Description (${effectiveDesc.length}/160 chars)`,
        passed: effectiveDesc.length >= 80 && effectiveDesc.length <= 165,
        hint: 'Aim for 80–165 characters for rich search snippets.',
        weight: 25,
      },
      {
        id: 'cover',
        label: 'Cover image & alt/caption',
        passed: Boolean(coverImage.trim()) && Boolean(coverCaption.trim()),
        hint: 'Add both a cover image and descriptive caption.',
        weight: 20,
      },
      {
        id: 'headings',
        label: 'Section headings (H2/H3)',
        passed: hasHeadings,
        hint: 'Use ## or ### headings to structure long-form essays.',
        weight: 15,
      },
      {
        id: 'depth',
        label: `Editorial depth (${words} words · ~${readingMinutes} min)`,
        passed: words >= 250,
        hint: 'Articles above 250 words perform better in search.',
        weight: 15,
      },
    ];

    const score = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
    return { checks, score, words, readingMinutes };
  }, [title, metaTitle, metaDescription, subtitle, coverImage, coverCaption, content]);

  const badgeColor =
    analysis.score >= 80
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : analysis.score >= 50
        ? 'text-amber-800 bg-amber-50 border-amber-200'
        : 'text-[#C93B2B] bg-[#FDF2F0] border-[#F2C5C0]';

  return (
    <div className="bg-[#FFFFFF] border border-[#E4E4DC] p-4 space-y-3">
      <div className="flex items-center justify-between border-b border-[#EDEDE6] pb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-editorial-sans font-bold uppercase tracking-wider text-[#111215]">
          <Gauge className="w-4 h-4 text-[#C93B2B]" />
          <span>SEO & Readability</span>
        </span>
        <span
          className={`px-2 py-0.5 text-xs font-editorial-mono font-bold border ${badgeColor}`}
        >
          {analysis.score}/100
        </span>
      </div>

      <div className="h-1.5 w-full bg-[#EDEDE6] overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            analysis.score >= 80
              ? 'bg-emerald-600'
              : analysis.score >= 50
                ? 'bg-amber-500'
                : 'bg-[#C93B2B]'
          }`}
          style={{ width: `${analysis.score}%` }}
        />
      </div>

      <ul className="space-y-2">
        {analysis.checks.map((check) => (
          <li key={check.id} className="flex items-start gap-2 text-xs">
            {check.passed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-[#C93B2B] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <div className="font-medium text-[#111215]">{check.label}</div>
              {!check.passed && (
                <div className="text-[11px] text-[#8E8F96]">{check.hint}</div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};
