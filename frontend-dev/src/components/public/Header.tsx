import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Menu, X, Globe } from 'lucide-react';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';

export const Header: React.FC = () => {
  const { settings } = useBlog();
  const { language, toggleLanguage, t } = useLanguage();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: t('nav.journal'), href: '/blog' },
    { label: t('nav.about'), href: '/about' },
    { label: t('nav.search'), href: '/search' },
  ];

  const isActive = (path: string) => {
    if (path === '/blog') {
      return location.pathname.startsWith('/blog');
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
          <nav className="hidden md:flex items-center space-x-6 text-xs font-semibold uppercase tracking-widest font-editorial-sans">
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

            {/* Search shortcut */}
            <Link
              to="/search"
              className="text-[#585960] hover:text-[#111215] p-1 transition-colors"
              title={t('nav.search')}
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </Link>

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
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
