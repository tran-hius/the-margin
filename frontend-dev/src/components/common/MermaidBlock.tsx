import React, { useEffect, useId, useState } from 'react';
import { AlertTriangle, Code2 } from 'lucide-react';

interface MermaidBlockProps {
  chart: string;
}

export const MermaidBlock: React.FC<MermaidBlockProps> = ({ chart }) => {
  const reactId = useId().replace(/:/g, '');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const renderDiagram = async () => {
      try {
        const mermaidModule = await import('mermaid');
        const mermaid = mermaidModule.default;
        const themeAttr = document.documentElement.getAttribute('data-theme');
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: themeAttr === 'dark' ? 'dark' : 'neutral',
          fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif',
        });

        const { svg: rendered } = await mermaid.render(
          `margin-mermaid-${reactId}`,
          chart.trim(),
        );
        if (!cancelled) {
          setSvg(rendered);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to render Mermaid diagram',
          );
          setSvg('');
        }
      }
    };

    void renderDiagram();
    return () => {
      cancelled = true;
    };
  }, [chart, reactId]);

  return (
    <div className="my-8 border border-[#E4E4DC] bg-[#FFFFFF] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#E4E4DC] bg-[#F4F4EE] text-[11px] font-editorial-mono uppercase tracking-wider text-[#585960]">
        <span>Mermaid Diagram</span>
        <button
          type="button"
          onClick={() => setShowSource((prev) => !prev)}
          className="inline-flex items-center gap-1 hover:text-[#111215] transition-colors cursor-pointer"
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>{showSource ? 'Diagram' : 'Source'}</span>
        </button>
      </div>

      {error ? (
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs text-[#C93B2B] font-editorial-mono">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <pre className="p-3 bg-[#111215] text-[#F3F4F6] text-xs font-editorial-mono overflow-x-auto m-0">
            <code>{chart}</code>
          </pre>
        </div>
      ) : showSource ? (
        <pre className="p-4 bg-[#111215] text-[#F3F4F6] text-xs font-editorial-mono overflow-x-auto m-0">
          <code>{chart}</code>
        </pre>
      ) : svg ? (
        <div
          className="p-6 overflow-x-auto flex justify-center [&>svg]:max-w-full [&>svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="p-8 text-center text-xs font-editorial-mono text-[#8E8F96]">
          Rendering diagram...
        </div>
      )}
    </div>
  );
};
