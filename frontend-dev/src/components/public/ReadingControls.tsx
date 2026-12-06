import React, { useEffect, useState } from 'react';
import { Type, Maximize2, Minimize2, AlignJustify } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export type FontScale = 'sm' | 'md' | 'lg';
export type LineSpacing = 'compact' | 'comfortable' | 'relaxed';

export interface ReadingPreferences {
  fontScale: FontScale;
  lineSpacing: LineSpacing;
  focusMode: boolean;
}

const STORAGE_KEY = 'margin_reading_prefs_v1';

const DEFAULT_PREFS: ReadingPreferences = {
  fontScale: 'md',
  lineSpacing: 'comfortable',
  focusMode: false,
};

function loadPrefs(): ReadingPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReadingPreferences>;
    return {
      fontScale:
        parsed.fontScale === 'sm' ||
        parsed.fontScale === 'md' ||
        parsed.fontScale === 'lg'
          ? parsed.fontScale
          : 'md',
      lineSpacing:
        parsed.lineSpacing === 'compact' ||
        parsed.lineSpacing === 'comfortable' ||
        parsed.lineSpacing === 'relaxed'
          ? parsed.lineSpacing
          : 'comfortable',
      focusMode: false,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function useReadingPreferences() {
  const [prefs, setPrefs] = useState<ReadingPreferences>(loadPrefs);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          fontScale: prefs.fontScale,
          lineSpacing: prefs.lineSpacing,
        }),
      );
    } catch {
      // ignore storage errors
    }
  }, [prefs.fontScale, prefs.lineSpacing]);

  useEffect(() => {
    if (prefs.focusMode) {
      document.documentElement.setAttribute('data-focus-mode', 'true');
    } else {
      document.documentElement.removeAttribute('data-focus-mode');
    }
    return () => {
      document.documentElement.removeAttribute('data-focus-mode');
    };
  }, [prefs.focusMode]);

  return { prefs, setPrefs };
}

interface ReadingControlsProps {
  prefs: ReadingPreferences;
  onChange: React.Dispatch<React.SetStateAction<ReadingPreferences>>;
}

export const ReadingControls: React.FC<ReadingControlsProps> = ({
  prefs,
  onChange,
}) => {
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const cycleLineSpacing = () => {
    onChange((prev) => ({
      ...prev,
      lineSpacing:
        prev.lineSpacing === 'compact'
          ? 'comfortable'
          : prev.lineSpacing === 'comfortable'
            ? 'relaxed'
            : 'compact',
    }));
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 text-[11px] font-editorial-mono">
      <div
        className="inline-flex items-center border border-[#E4E4DC] bg-[#FFFFFF]"
        role="group"
        aria-label={isVi ? 'Cỡ chữ' : 'Font size'}
      >
        <span className="px-2 py-1 text-[#8E8F96] border-r border-[#E4E4DC]">
          <Type className="w-3.5 h-3.5" />
        </span>
        {(['sm', 'md', 'lg'] as FontScale[]).map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => onChange((prev) => ({ ...prev, fontScale: size }))}
            className={`px-2 py-1 uppercase transition-colors cursor-pointer ${
              prefs.fontScale === size
                ? 'bg-[#111215] text-[#FBFBF9] font-bold'
                : 'text-[#585960] hover:text-[#111215]'
            }`}
            title={
              size === 'sm'
                ? isVi
                  ? 'Cỡ chữ nhỏ'
                  : 'Small text'
                : size === 'md'
                  ? isVi
                    ? 'Cỡ chữ chuẩn'
                    : 'Default text'
                  : isVi
                    ? 'Cỡ chữ lớn'
                    : 'Large text'
            }
          >
            {size === 'sm' ? 'A-' : size === 'md' ? 'A' : 'A+'}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={cycleLineSpacing}
        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E4E4DC] bg-[#FFFFFF] text-[#585960] hover:text-[#111215] hover:border-[#111215] transition-colors cursor-pointer"
        title={isVi ? 'Đổi giãn dòng' : 'Cycle line height'}
      >
        <AlignJustify className="w-3.5 h-3.5" />
        <span className="uppercase">{prefs.lineSpacing}</span>
      </button>

      <button
        type="button"
        onClick={() =>
          onChange((prev) => ({ ...prev, focusMode: !prev.focusMode }))
        }
        className={`inline-flex items-center gap-1 px-2.5 py-1 border transition-colors cursor-pointer ${
          prefs.focusMode
            ? 'bg-[#C93B2B] text-white border-[#C93B2B]'
            : 'border-[#E4E4DC] bg-[#FFFFFF] text-[#585960] hover:text-[#111215] hover:border-[#111215]'
        }`}
        title={isVi ? 'Chế độ tập trung đọc' : 'Toggle Focus Reading Mode'}
      >
        {prefs.focusMode ? (
          <Minimize2 className="w-3.5 h-3.5" />
        ) : (
          <Maximize2 className="w-3.5 h-3.5" />
        )}
        <span className="uppercase">
          {prefs.focusMode
            ? isVi
              ? 'Thoát Tập Trung'
              : 'Exit Focus'
            : isVi
              ? 'Tập Trung'
              : 'Focus'}
        </span>
      </button>
    </div>
  );
};
