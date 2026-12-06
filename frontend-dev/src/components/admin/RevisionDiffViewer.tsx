import React, { useMemo } from 'react';

interface DiffLine {
  type: 'same' | 'added' | 'removed';
  text: string;
}

function computeLineDiff(beforeText: string, afterText: string): DiffLine[] {
  const a = beforeText.replace(/\r\n/g, '\n').split('\n');
  const b = afterText.replace(/\r\n/g, '\n').split('\n');

  // Guard against extremely large documents with a simple fallback
  if (a.length * b.length > 400_000) {
    return [
      ...a.map((text): DiffLine => ({ type: 'removed', text })),
      ...b.map((text): DiffLine => ({ type: 'added', text })),
    ];
  }

  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      result.push({ type: 'same', text: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      result.push({ type: 'removed', text: a[i] });
      i += 1;
    } else {
      result.push({ type: 'added', text: b[j] });
      j += 1;
    }
  }
  while (i < m) {
    result.push({ type: 'removed', text: a[i++] });
  }
  while (j < n) {
    result.push({ type: 'added', text: b[j++] });
  }
  return result;
}

interface RevisionDiffViewerProps {
  revisionContent: string;
  currentContent: string;
}

export const RevisionDiffViewer: React.FC<RevisionDiffViewerProps> = ({
  revisionContent,
  currentContent,
}) => {
  const lines = useMemo(
    () => computeLineDiff(currentContent, revisionContent),
    [currentContent, revisionContent],
  );

  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const line of lines) {
      if (line.type === 'added') added += 1;
      else if (line.type === 'removed') removed += 1;
    }
    return { added, removed };
  }, [lines]);

  return (
    <div className="border border-[#E4E4DC] bg-[#FFFFFF] overflow-hidden">
      <div className="px-3 py-2 bg-[#F4F4EE] border-b border-[#E4E4DC] flex items-center justify-between text-[11px] font-editorial-mono">
        <span className="text-[#585960]">
          Diff: Current Draft → Selected Revision
        </span>
        <span className="space-x-2">
          <span className="text-emerald-700 font-bold">+{stats.added}</span>
          <span className="text-[#C93B2B] font-bold">-{stats.removed}</span>
        </span>
      </div>
      <div className="max-h-72 overflow-y-auto font-editorial-mono text-[11px] leading-relaxed">
        {lines.map((line, idx) => (
          <div
            key={idx}
            className={`px-3 py-0.5 whitespace-pre-wrap break-words ${
              line.type === 'added'
                ? 'bg-emerald-50 text-emerald-900'
                : line.type === 'removed'
                  ? 'bg-[#FDF2F0] text-[#9B2216] line-through'
                  : 'text-[#585960]'
            }`}
          >
            <span className="inline-block w-4 select-none opacity-60">
              {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
            </span>
            {line.text || ' '}
          </div>
        ))}
      </div>
    </div>
  );
};
