import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Rss, Check } from 'lucide-react';
import { GithubIcon, TwitterIcon, LinkedinIcon } from '../common/BrandIcons';
import { useBlog } from '../../context/BlogContext';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../context/LanguageContext';
import { studioApi } from '../../services/studioApi';

export const Footer: React.FC = () => {
  const { settings, categories } = useBlog();
  const { showToast } = useToast();
  const { language, t } = useLanguage();
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      showToast({
        type: 'error',
        title: t('footer.invalidEmailTitle'),
        message: t('footer.invalidEmailMsg'),
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await studioApi.subscribe(email.trim(), language);
      setIsSubscribed(true);
      showToast({
        type: 'success',
        title: t('footer.subscribedTitle'),
        message: res.message,
      });
      setEmail('');
    } catch (err) {
      showToast({
        type: 'error',
        title: language === 'vi' ? 'Đăng ký thất bại' : 'Subscription Failed',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to subscribe right now.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="mt-24 border-t border-[#E4E4DC] bg-[#F4F4EE]/60 text-[#111215]">
      {/* Top Colophon Row */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16">
          {/* Col 1: Brand & Manifesto */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold font-editorial-serif tracking-tight text-[#111215]">
                {settings.blogName}
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#C93B2B]" />
            </div>
            <p className="text-sm font-editorial-serif text-[#585960] leading-relaxed max-w-sm">
              {settings.blogTagline}
            </p>
            <p className="text-xs text-[#8E8F96] font-editorial-mono leading-relaxed pt-2">
              {t('footer.typeset')}
            </p>
          </div>

          {/* Col 2: Taxonomy & Navigation */}
          <div className="md:col-span-3 space-y-3 font-editorial-sans">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-[#111215]">
              {t('footer.taxonomyIndex')}
            </h4>
            <ul className="space-y-2 text-xs text-[#585960]">
              <li>
                <Link to="/blog" className="hover:text-[#C93B2B] transition-colors">
                  {t('footer.allEssays')}
                </Link>
              </li>
              <li>
                <Link to="/archive" className="hover:text-[#C93B2B] transition-colors">
                  Archive
                </Link>
              </li>
              <li>
                <Link to="/series" className="hover:text-[#C93B2B] transition-colors">
                  Series
                </Link>
              </li>
              <li>
                <Link to="/reading-list" className="hover:text-[#C93B2B] transition-colors">
                  Reading List
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link to={`/categories/${cat.slug}`} className="hover:text-[#C93B2B] transition-colors">
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/about" className="hover:text-[#C93B2B] transition-colors">
                  {t('footer.aboutAuthor')}
                </Link>
              </li>
              <li>
                <Link to="/search" className="hover:text-[#C93B2B] transition-colors">
                  {t('footer.fullSearch')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Newsletter Dispatch */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-widest font-editorial-sans text-[#111215]">
              {settings.newsletterHeadline}
            </h4>
            <p className="text-xs text-[#585960] font-editorial-serif leading-relaxed">
              {settings.newsletterDescription}
            </p>

            <form onSubmit={handleSubscribe} className="pt-2">
              {isSubscribed ? (
                <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{t('footer.subscribed')}</span>
                </div>
              ) : (
                <div className="flex">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    className="flex-1 min-w-0 bg-[#FFFFFF] border border-r-0 border-[#E4E4DC] px-3 py-2 text-xs text-[#111215] placeholder-[#8E8F96] focus:outline-none focus:border-[#111215]"
                    aria-label="Email address"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-3.5 py-2 bg-[#111215] text-[#FBFBF9] hover:bg-[#C93B2B] transition-colors text-xs font-semibold uppercase tracking-wider flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <span>{t('footer.join')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-16 pt-8 border-t border-[#E4E4DC] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-editorial-sans text-[#8E8F96]">
          <div className="flex items-center gap-4">
            <span>© {new Date().getFullYear()} {settings.authorName}. {t('footer.rights')}</span>
            <span>·</span>
            <span>{t('footer.publishing')}</span>
          </div>

          <div className="flex items-center space-x-4 text-[#585960]">
            <a
              href={settings.socialLinks.github}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111215] transition-colors"
              aria-label="GitHub"
            >
              <GithubIcon className="w-4 h-4" />
            </a>
            <a
              href={settings.socialLinks.twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111215] transition-colors"
              aria-label="Twitter / X"
            >
              <TwitterIcon className="w-4 h-4" />
            </a>
            <a
              href={settings.socialLinks.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111215] transition-colors"
              aria-label="LinkedIn"
            >
              <LinkedinIcon className="w-4 h-4" />
            </a>
            <a
              href={settings.socialLinks.rss}
              className="hover:text-[#C93B2B] transition-colors"
              title="RSS Feed"
              aria-label="RSS Feed"
            >
              <Rss className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
