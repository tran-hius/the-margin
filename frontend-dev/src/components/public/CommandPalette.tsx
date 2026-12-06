import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  FileText,
  Folder,
  Hash,
  Layers,
  Calendar,
  Bookmark,
  Sun,
  Moon,
  BookOpen,
  Globe,
  CornerDownLeft,
} from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  discoveryApi,
  foldText,
  type SearchHit,
} from '../../services/discoveryApi';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onCycleTheme?: () => void;
}

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  subtitle?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onCycleTheme,
}) => {
  const navigate = useNavigate();
  const { posts, categories, tags } = useBlog();
  const { language, toggleLanguage } = useLanguage();
  const isVi = language === 'vi';

  const [query, setQuery] = useState('');
  const [serverHits, setServerHits] = useState<SearchHit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setServerHits(null);
      setActiveIndex(0);
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setServerHits(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const debounce = window.setTimeout(async () => {
      try {
        const res = await discoveryApi.search(trimmed, {
          limit: 6,
          signal: controller.signal,
        });
        setServerHits(res.items);
      } catch {
        setServerHits(null);
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(debounce);
      controller.abort();
    };
  }, [open, query]);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (path: string) => {
      onClose();
      navigate(path);
    };

    const trimmed = query.trim();
    const folded = foldText(trimmed);
    const list: PaletteItem[] = [];

    if (trimmed.length >= 2) {
      const articleGroup = isVi ? 'Bài Viết' : 'Articles';
      if (serverHits && serverHits.length > 0) {
        serverHits.forEach((hit) => {
          list.push({
            id: `hit-${hit.id}`,
            group: articleGroup,
            label: hit.title,
            subtitle: hit.category?.name || `${hit.readingMinutes} min`,
            icon: <FileText className="w-4 h-4 text-[#C93B2B]" />,
            onSelect: () => go(`/blog/${hit.slug}`),
          });
        });
      } else {
        posts
          .filter(
            (p) =>
              p.status === 'published' &&
              (foldText(p.title).includes(folded) ||
                foldText(p.subtitle).includes(folded) ||
                foldText(p.content).includes(folded)),
          )
          .slice(0, 6)
          .forEach((p) => {
            list.push({
              id: `post-${p.id}`,
              group: articleGroup,
              label: p.title,
              subtitle: p.readingTime,
              icon: <FileText className="w-4 h-4 text-[#C93B2B]" />,
              onSelect: () => go(`/blog/${p.slug}`),
            });
          });
      }

      const catGroup = isVi ? 'Chuyên Mục' : 'Categories';
      categories
        .filter((c) => foldText(c.name).includes(folded))
        .slice(0, 4)
        .forEach((c) => {
          list.push({
            id: `cat-${c.id}`,
            group: catGroup,
            label: c.name,
            subtitle: `/categories/${c.slug}`,
            icon: <Folder className="w-4 h-4 text-[#8E8F96]" />,
            onSelect: () => go(`/categories/${c.slug}`),
          });
        });

      const tagGroup = isVi ? 'Thẻ' : 'Tags';
      tags
        .filter((t) => foldText(t.name).includes(folded))
        .slice(0, 4)
        .forEach((t) => {
          list.push({
            id: `tag-${t.id}`,
            group: tagGroup,
            label: `#${t.name}`,
            subtitle: `/tags/${t.slug}`,
            icon: <Hash className="w-4 h-4 text-[#8E8F96]" />,
            onSelect: () => go(`/tags/${t.slug}`),
          });
        });

      list.push({
        id: 'full-search',
        group: isVi ? 'Tìm Kiếm Toàn Văn' : 'Full Search',
        label: isVi
          ? `Xem tất cả kết quả cho "${trimmed}"`
          : `View all results for "${trimmed}"`,
        icon: <Search className="w-4 h-4 text-[#C93B2B]" />,
        onSelect: () => go(`/search?q=${encodeURIComponent(trimmed)}`),
      });

      return list;
    }

    const navGroup = isVi ? 'Điều Hướng Nhanh' : 'Navigation';
    list.push(
      {
        id: 'nav-blog',
        group: navGroup,
        label: isVi ? 'Tất Cả Bài Viết' : 'All Essays',
        subtitle: '/blog',
        icon: <FileText className="w-4 h-4 text-[#585960]" />,
        onSelect: () => go('/blog'),
      },
      {
        id: 'nav-archive',
        group: navGroup,
        label: isVi ? 'Lưu Trữ Theo Thời Gian' : 'Chronological Archive',
        subtitle: '/archive',
        icon: <Calendar className="w-4 h-4 text-[#585960]" />,
        onSelect: () => go('/archive'),
      },
      {
        id: 'nav-series',
        group: navGroup,
        label: isVi ? 'Chuỗi Chuyên Đề (Series)' : 'Editorial Series',
        subtitle: '/series',
        icon: <Layers className="w-4 h-4 text-[#585960]" />,
        onSelect: () => go('/series'),
      },
      {
        id: 'nav-reading-list',
        group: navGroup,
        label: isVi ? 'Danh Sách Đọc Sau' : 'Reading List',
        subtitle: '/reading-list',
        icon: <Bookmark className="w-4 h-4 text-[#585960]" />,
        onSelect: () => go('/reading-list'),
      },
      {
        id: 'nav-search',
        group: navGroup,
        label: isVi ? 'Trang Tìm Kiếm Chuyên Sâu' : 'Full-Text Search',
        subtitle: '/search',
        icon: <Search className="w-4 h-4 text-[#585960]" />,
        onSelect: () => go('/search'),
      },
    );

    const actionGroup = isVi ? 'Tùy Chỉnh Giao Diện' : 'Preferences';
    if (onCycleTheme) {
      const currentTheme =
        document.documentElement.getAttribute('data-theme') || 'light';
      list.push({
        id: 'action-theme',
        group: actionGroup,
        label: isVi
          ? 'Chuyển chế độ màu (Giấy Sáng / Sepia / Tối)'
          : 'Cycle reading theme (Paper / Sepia / Dark)',
        icon:
          currentTheme === 'dark' ? (
            <Moon className="w-4 h-4 text-[#C93B2B]" />
          ) : currentTheme === 'sepia' ? (
            <BookOpen className="w-4 h-4 text-[#C93B2B]" />
          ) : (
            <Sun className="w-4 h-4 text-[#C93B2B]" />
          ),
        onSelect: () => {
          onCycleTheme();
        },
      });
    }

    list.push({
      id: 'action-lang',
      group: actionGroup,
      label: isVi ? 'Switch interface to English (EN)' : 'Chuyển sang Tiếng Việt (VI)',
      icon: <Globe className="w-4 h-4 text-[#C93B2B]" />,
      onSelect: () => {
        toggleLanguage();
      },
    });

    return list;
  }, [
    query,
    serverHits,
    posts,
    categories,
    tags,
    isVi,
    navigate,
    onClose,
    onCycleTheme,
    toggleLanguage,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [items.length, query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          items.length ? (prev - 1 + items.length) % items.length : 0,
        );
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, items, activeIndex, onClose]);

  if (!open) return null;

  const groups = Array.from(new Set(items.map((item) => item.group)));

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E1014]/60 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#FFFFFF] border-2 border-[#111215] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E4E4DC]">
          <Search className="w-4 h-4 text-[#C93B2B] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isVi
                ? 'Tìm bài viết, chuyên mục, thẻ hoặc lệnh nhanh...'
                : 'Search essays, topics, tags, or jump to a view...'
            }
            className="flex-1 bg-transparent text-sm font-editorial-sans text-[#111215] placeholder-[#8E8F96] focus:outline-none"
          />
          {loading && (
            <span className="text-[10px] font-editorial-mono uppercase text-[#8E8F96]">
              {isVi ? 'Đang tìm...' : 'Searching...'}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#8E8F96] hover:text-[#111215] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto divide-y divide-[#EDEDE6]">
          {groups.map((group) => (
            <div key={group} className="py-2">
              <div className="px-4 py-1 text-[10px] font-editorial-mono uppercase tracking-widest text-[#8E8F96]">
                {group}
              </div>
              {items
                .map((item, idx) => ({ item, idx }))
                .filter(({ item }) => item.group === group)
                .map(({ item, idx }) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.onSelect}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F4F4EE] text-[#111215]'
                          : 'text-[#585960] hover:bg-[#F4F4EE]/60'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="shrink-0">{item.icon}</span>
                        <span className="text-sm font-editorial-sans font-medium truncate text-[#111215]">
                          {item.label}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        {item.subtitle && (
                          <span className="text-[11px] font-editorial-mono text-[#8E8F96]">
                            {item.subtitle}
                          </span>
                        )}
                        {selected && (
                          <CornerDownLeft className="w-3.5 h-3.5 text-[#C93B2B]" />
                        )}
                      </span>
                    </button>
                  );
                })}
            </div>
          ))}
        </div>

        <div className="px-4 py-2 bg-[#F4F4EE] border-t border-[#E4E4DC] flex items-center justify-between text-[10px] font-editorial-mono text-[#8E8F96]">
          <span>↑↓ {isVi ? 'Di chuyển' : 'Navigate'} · ↵ {isVi ? 'Chọn' : 'Open'}</span>
          <span>ESC {isVi ? 'Đóng' : 'Close'}</span>
        </div>
      </div>
    </div>
  );
};
