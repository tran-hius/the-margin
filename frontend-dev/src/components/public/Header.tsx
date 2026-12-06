import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Menu, X, Globe, Sun, BookOpen, Moon, Rss, Bookmark } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { useReaderStorage } from '../../lib/readerStorage';

export type EditorialTheme = 'light' | 'sepia' | 'dark';

const THEME_STORAGE_KEY = 'vibe_blog_editorial_theme_v1';

interface HeaderProps {
  onOpenCommandPalette?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenCommandPalette }) => {
  const { settings } = useBlog();
  const { language, toggleLanguage, t } = useLanguage();
  const { bookmarks } = useReaderStorage();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<EditorialTheme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'sepia' || saved === 'dark') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const onThemeSync = (e: Event) => {
      const next = (e as CustomEvent<EditorialTheme>).detail;
      if (next === 'light' || next === 'sepia' || next === 'dark') {
        setTheme(next);
      }
    };
    window.addEventListener('margin:theme-change', onThemeSync);
    return () => window.removeEventListener('margin:theme-change', onThemeSync);
  }, []);

  const cycleTheme = () => {
    setTheme((prev) =>
      prev === 'light' ? 'sepia' : prev === 'sepia' ? 'dark' : 'light',
    );
  };

  const themeLabel =
    theme === 'light'
      ? language === 'vi'
        ? 'Giấy Sáng'
        : 'Paper'
      : theme === 'sepia'
        ? 'Sepia'
        : language === 'vi'
          ? 'Tối'
          : 'Dark';

  const navLinks = [
    { label: t('nav.journal'), href: '/blog' },
    { label: language === 'vi' ? 'Chuyên Đề' : 'Series', href: '/series' },
    { label: language === 'vi' ? 'Lưu Trữ' : 'Archive', href: '/archive' },
    { label: t('nav.about'), href: '/about' },
  ];

  const isActive = (path: string) => {
    if (path === '/blog') {
      return location.pathname.startsWith('/blog');
    }
    if (path === '/series') {
      return location.pathname.startsWith('/series');
    }
    return location.pathname === path;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FBFBF9]/95 backdrop-blur-md border-b border-[#E4E4DC] transition-all">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Brand Name / Logo */}
          <div className="flex items-baseline gap-3">
            <Link
              to="/"
              className="group flex items-baseline gap-2 text-xl sm:text-2xl font-bold font-editorial-serif tracking-tight text-[#111215] hover:text-[#C93B2B] transition-colors"
            >
              <span>{settings.blogName}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#C93B2B] group-hover:scale-125 transition-transform" />
            </Link>
            <span className="hidden md:inline-block text-[11px] font-editorial-mono uppercase tracking-widest text-[#8E8F96] border-l border-[#E4E4DC] pl-3 py-0.5">
              {t('nav.edition')}
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-5 text-xs font-semibold uppercase tracking-widest font-editorial-sans">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  to={link.href}
                  className={`transition-colors py-1 relative ${
                    active
                      ? 'text-[#C93B2B]'
                      : 'text-[#585960] hover:text-[#111215]'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C93B2B]" />
                  )}
                </Link>
              );
            })}

            {/* Command Palette / Search shortcut */}
            {onOpenCommandPalette ? (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-editorial-mono text-[#585960] hover:text-[#111215] bg-[#FFFFFF] border border-[#E4E4DC] hover:border-[#111215] transition-colors cursor-pointer"
                title={language === 'vi' ? 'Tìm nhanh (Ctrl+K)' : 'Quick search (Ctrl+K)'}
                aria-label="Open Command Palette"
              >
                <Search className="w-3.5 h-3.5" />
                <kbd className="text-[10px]">Ctrl K</kbd>
              </button>
            ) : (
              <Link
                to="/search"
                className="text-[#585960] hover:text-[#111215] p-1 transition-colors"
                title={t('nav.search')}
                aria-label="Search"
              >
                <Search className="w-4 h-4" />
              </Link>
            )}

            {/* Reading List shortcut */}
            <Link
              to="/reading-list"
              className="relative text-[#585960] hover:text-[#C93B2B] p-1 transition-colors"
              title={language === 'vi' ? 'Danh Sách Đọc' : 'Reading List'}
              aria-label="Reading List"
            >
              <Bookmark className="w-4 h-4" />
              {bookmarks.length > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[15px] h-[15px] px-1 bg-[#C93B2B] text-white text-[9px] font-editorial-mono font-bold flex items-center justify-center">
                  {bookmarks.length}
                </span>
              )}
            </Link>

            {/* RSS Feed Link */}
            <a
              href="/rss.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#585960] hover:text-[#C93B2B] p-1 transition-colors"
              title="RSS Feed (/rss.xml)"
              aria-label="RSS Feed"
            >
              <Rss className="w-4 h-4" />
            </a>

            {/* Reading Theme Switcher (Paper / Sepia / Carbon Dark) */}
            <button
              type="button"
              onClick={cycleTheme}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-editorial-mono font-bold uppercase tracking-wider text-[#111215] bg-[#FFFFFF] hover:border-[#111215] border border-[#E4E4DC] transition-colors cursor-pointer"
              title={
                language === 'vi'
                  ? 'Đổi giao diện đọc: Giấy Sáng / Sepia / Tối'
                  : 'Switch reading mode: Paper / Sepia / Dark'
              }
            >
              {theme === 'light' && <Sun className="w-3.5 h-3.5 text-[#C93B2B]" />}
              {theme === 'sepia' && <BookOpen className="w-3.5 h-3.5 text-[#C93B2B]" />}
              {theme === 'dark' && <Moon className="w-3.5 h-3.5 text-[#C93B2B]" />}
              <span>{themeLabel}</span>
            </button>

            {/* Language Switcher (VI / EN) */}
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-editorial-mono font-bold uppercase tracking-wider text-[#111215] bg-[#FFFFFF] hover:bg-[#111215] hover:text-[#FBFBF9] border border-[#E4E4DC] transition-colors cursor-pointer"
              title={language === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
            >
              <Globe className="w-3.5 h-3.5 text-[#C93B2B]" />
              <span>{language === 'vi' ? 'VI' : 'EN'}</span>
            </button>
          </nav>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={cycleTheme}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-editorial-mono font-bold uppercase border border-[#E4E4DC] bg-[#FFFFFF] text-[#111215]"
              aria-label="Toggle reading theme"
            >
              {theme === 'light' && <Sun className="w-3 h-3 text-[#C93B2B]" />}
              {theme === 'sepia' && <BookOpen className="w-3 h-3 text-[#C93B2B]" />}
              {theme === 'dark' && <Moon className="w-3 h-3 text-[#C93B2B]" />}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-editorial-mono font-bold uppercase border border-[#E4E4DC] bg-[#FFFFFF] text-[#111215]"
            >
              <Globe className="w-3 h-3 text-[#C93B2B]" />
              <span>{language === 'vi' ? 'VI' : 'EN'}</span>
            </button>
            <Link
              to="/search"
              className="text-[#585960] hover:text-[#111215] p-2"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </Link>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-[#111215] hover:bg-[#F4F4EE] transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-[#E4E4DC] bg-[#FFFFFF] animate-in slide-in-from-top-2 duration-150">
          <div className="px-5 py-4 space-y-3 font-editorial-sans">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block py-2 text-sm font-semibold uppercase tracking-wider ${
                  isActive(link.href) ? 'text-[#C93B2B]' : 'text-[#111215]'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-[#EDEDE6] flex items-center justify-between">
              <span className="text-xs text-[#8E8F96] font-editorial-mono">
                Zurich · San Francisco
              </span>
              <a
                href="/rss.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-editorial-mono text-[#C93B2B]"
              >
                <Rss className="w-3.5 h-3.5" />
                <span>RSS XML</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
