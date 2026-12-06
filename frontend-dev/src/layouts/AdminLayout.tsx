import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  FolderTree,
  Tags,
  Image as ImageIcon,
  MessageSquare,
  Mail,
  Settings,
  ExternalLink,
  Menu,
  X,
  Compass,
  LogOut,
  Lock,
  Globe,
} from 'lucide-react';
import { useBlog } from '../context/BlogContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../hooks/useAuth';
import { useAdminComments } from '../hooks/useComments';

export const AdminLayout: React.FC = () => {
  const { settings, posts } = useBlog();
  const { isAuthenticated, adminProfile, loginAdmin, logoutAdmin } = useAuth();
  const { counts: commentCounts } = useAdminComments(
    { page: 1, limit: 1 },
    isAuthenticated,
  );
  const { showToast } = useToast();
  const { language, toggleLanguage, t } = useLanguage();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [email, setEmail] = useState('tranhieudz2024@gmail.com');
  const [password, setPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const pendingCommentsCount = commentCounts.pending;
  const draftPostsCount = posts.filter((p) => p.status === 'draft').length;

  const navItems = [
    { label: t('admin.nav.overview'), href: '/admin', icon: LayoutDashboard, exact: true },
    {
      label: t('admin.nav.articles'),
      href: '/admin/posts',
      icon: FileText,
      badge: draftPostsCount ? `${draftPostsCount} ${t('admin.draftBadge')}` : undefined,
    },
    { label: t('admin.nav.newArticle'), href: '/admin/posts/create', icon: PlusCircle },
    { label: t('admin.nav.categories'), href: '/admin/categories', icon: FolderTree },
    { label: t('admin.nav.tags'), href: '/admin/tags', icon: Tags },
    { label: t('admin.nav.media'), href: '/admin/media', icon: ImageIcon },
    {
      label: t('admin.nav.comments'),
      href: '/admin/comments',
      icon: MessageSquare,
      badge: pendingCommentsCount ? `${pendingCommentsCount}` : undefined,
      badgeColor: 'bg-[#C93B2B]',
    },
    {
      label: language === 'vi' ? 'Bản Tin' : 'Subscribers',
      href: '/admin/subscribers',
      icon: Mail,
    },
    { label: t('admin.nav.settings'), href: '/admin/settings', icon: Settings },
  ];

  const isCurrent = (href: string, exact = false) => {
    if (exact) return location.pathname === href;
    return location.pathname.startsWith(href);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setIsLoggingIn(true);
    try {
      await loginAdmin(email.trim(), password);
      setPassword('');
      showToast({
        type: 'success',
        title: t('admin.toast.authSuccessTitle'),
        message: t('admin.toast.authSuccessMsg'),
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: t('admin.toast.authFailTitle'),
        message:
          err instanceof Error ? err.message : 'Invalid Admin credentials.',
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    showToast({
      type: 'info',
      title: t('admin.toast.logoutTitle'),
      message: t('admin.toast.logoutMsg'),
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0D0F12] text-[#E5E5DE] flex items-center justify-center p-4 font-editorial-sans">
        <div className="max-w-md w-full bg-[#131519] border border-[#22242B] p-8 space-y-6 shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#22242B] pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 bg-[#C93B2B] text-white flex items-center justify-center font-bold text-xs font-editorial-mono">
                M
              </div>
              <span className="font-bold text-sm tracking-widest uppercase text-white">
                Margin Studio
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleLanguage}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-editorial-mono font-bold uppercase border border-[#27282D] bg-[#0D0F12] text-white hover:border-[#C93B2B] cursor-pointer"
              >
                <Globe className="w-3 h-3 text-[#C93B2B]" />
                <span>{language === 'vi' ? 'VI' : 'EN'}</span>
              </button>
              <Lock className="w-4 h-4 text-[#C93B2B]" />
            </div>
          </div>

          <div>
            <h1 className="text-xl font-bold font-editorial-serif text-white">
              {t('admin.loginTitle')}
            </h1>
            <p className="text-xs text-[#8E8F96] mt-1">
              {t('admin.loginSubtitle')}
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-editorial-mono uppercase tracking-wider text-[#8E8F96] mb-1">
                {t('admin.emailLabel')}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0D0F12] border border-[#27282D] px-3 py-2 text-xs text-white font-editorial-mono focus:outline-none focus:border-[#C93B2B]"
              />
            </div>

            <div>
              <label className="block text-[10px] font-editorial-mono uppercase tracking-wider text-[#8E8F96] mb-1">
                {t('admin.passwordLabel')}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#0D0F12] border border-[#27282D] px-3 py-2 text-xs text-white font-editorial-mono focus:outline-none focus:border-[#C93B2B]"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-2.5 bg-[#C93B2B] hover:bg-[#A82E20] text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
            >
              {isLoggingIn ? t('admin.authenticating') : t('admin.enterStudio')}
            </button>
          </form>

          <div className="pt-3 border-t border-[#22242B] flex items-center justify-between text-xs text-[#8E8F96]">
            <Link to="/" className="hover:text-white transition-colors">
              {t('admin.returnPublic')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBFBF9] flex font-editorial-sans text-[#111215]">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Admin Sidebar */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0D0F12] text-[#E5E5DE] border-r border-[#22242B] flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Studio Brandmark */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-[#22242B]">
            <Link to="/admin" className="flex items-center gap-2.5 group">
              <div className="w-6 h-6 bg-[#C93B2B] text-white flex items-center justify-center font-bold text-xs font-editorial-mono">
                M
              </div>
              <span className="font-bold text-sm tracking-widest uppercase font-editorial-sans text-white">
                Margin Studio
              </span>
            </Link>

            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-[#8E8F96] hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <div className="px-3 py-6 space-y-1">
            <span className="px-3 text-[10px] font-editorial-mono uppercase tracking-widest text-[#8E8F96] block mb-2">
              {t('admin.workspace')}
            </span>

            {navItems.map((item) => {
              const active = isCurrent(item.href, item.exact);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#181A1F] text-white border-l-2 border-[#C93B2B] font-semibold pl-2.5'
                      : 'text-[#8E8F96] hover:text-[#E5E5DE] hover:bg-[#131519]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-4 h-4 ${active ? 'text-[#C93B2B]' : 'text-[#8E8F96]'}`}
                    />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 font-editorial-mono text-white ${
                        item.badgeColor || 'bg-[#27282D]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Bottom Profile and Live Link */}
        <div className="p-4 border-t border-[#22242B] space-y-3">
          <Link
            to="/"
            target="_blank"
            className="flex items-center justify-between p-2 text-xs text-[#8E8F96] hover:text-white hover:bg-[#131519] transition-colors"
          >
            <span className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#C93B2B]" />
              <span>{t('admin.publicJournal')}</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          <div className="pt-3 border-t border-[#1C1E24] flex items-center justify-between gap-2 px-2">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={settings.authorAvatar}
                alt={settings.authorName}
                className="w-8 h-8 rounded-full object-cover border border-[#27282D]"
              />
              <div className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-white truncate">
                  {settings.authorName}
                </span>
                <span className="block text-[10px] font-editorial-mono text-[#8E8F96] truncate">
                  {adminProfile?.email || 'Editor in Chief'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title={t('admin.signOut')}
              className="p-1.5 text-[#8E8F96] hover:text-[#C93B2B] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Admin Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E4E4DC] h-16 flex items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 text-[#111215] hover:bg-[#F4F4EE]"
              aria-label="Open sidebar menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="text-xs font-editorial-mono uppercase tracking-widest text-[#8E8F96] hidden sm:inline-block">
              {t('admin.editorialControl')}
            </span>
            <span className="text-sm font-bold font-editorial-sans text-[#111215]">
              {location.pathname === '/admin' && t('admin.nav.overview')}
              {location.pathname === '/admin/posts' && t('admin.nav.articles')}
              {location.pathname === '/admin/posts/create' &&
                t('admin.nav.newArticle')}
              {location.pathname.includes('/edit') && 'Edit Dispatch'}
              {location.pathname === '/admin/categories' && t('admin.nav.categories')}
              {location.pathname === '/admin/tags' && t('admin.nav.tags')}
              {location.pathname === '/admin/media' && t('admin.nav.media')}
              {location.pathname === '/admin/comments' && t('admin.nav.comments')}
              {location.pathname === '/admin/settings' && t('admin.nav.settings')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-editorial-mono font-bold uppercase tracking-wider text-[#111215] bg-[#FBFBF9] hover:bg-[#111215] hover:text-white border border-[#E4E4DC] transition-colors cursor-pointer"
              title={language === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
            >
              <Globe className="w-3.5 h-3.5 text-[#C93B2B]" />
              <span>{language === 'vi' ? 'VI' : 'EN'}</span>
            </button>

            <Link
              to="/admin/posts/create"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{t('admin.compose')}</span>
            </Link>

            <Link
              to="/"
              target="_blank"
              className="text-xs font-semibold uppercase tracking-wider text-[#585960] hover:text-[#111215] flex items-center gap-1 px-3 py-1.5 border border-[#E4E4DC] bg-[#FBFBF9]"
            >
              <span>{t('admin.liveSite')}</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </header>

        {/* Content View */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
