import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, BookOpen, Terminal, Edit3 } from 'lucide-react';
import { GithubIcon, TwitterIcon, LinkedinIcon } from '../../components/common/BrandIcons';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';
import { SeoHead } from '../../components/common/SeoHead';

export const AboutPage: React.FC = () => {
  const { settings, isAuthenticated } = useBlog();
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const about = settings.about;
  const philosophyParagraphs = (about?.philosophyContent || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const backgroundParagraphs = (about?.backgroundContent || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const convictions = about?.convictions ?? [];
  const skills = about?.skills ?? [];
  const readingList = about?.readingList ?? [];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <SeoHead
        title={isVi ? `Về ${settings.authorName}` : `About ${settings.authorName}`}
        description={about?.subtitle}
        ogImage={settings.authorAvatar}
        canonicalPath="/about"
      />
      <div className="border-b border-[#111215] pb-6 mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block mb-2">
            {isVi ? 'Chuyên Luận Tiểu Sử' : 'Biographical Monograph'}
          </span>
          <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] tracking-tight">
            {isVi ? `Về ${settings.authorName}` : `About ${settings.authorName}`}
          </h1>
          <p className="mt-2 text-base font-editorial-serif text-[#585960]">
            {about?.subtitle}
          </p>
        </div>

        {isAuthenticated && (
          <Link
            to="/admin/settings"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#111215] bg-[#FFFFFF] hover:bg-[#111215] text-[#111215] hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{isVi ? 'Chỉnh Sửa Giới Thiệu' : 'Edit About'}</span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start mb-16">
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-[#E4E4DC] p-2 bg-[#FFFFFF]">
            <img
              src={settings.authorAvatar}
              alt={settings.authorName}
              className="w-full aspect-[4/5] object-cover grayscale contrast-110"
            />
            <div className="p-4 border-t border-[#EDEDE6] space-y-2 text-xs font-editorial-sans">
              <div className="flex items-center justify-between text-[#8E8F96]">
                <span className="font-editorial-mono text-[10px] uppercase tracking-wider">
                  {isVi ? 'Nơi Làm Việc' : 'Current Location'}
                </span>
                <span className="text-[#111215] font-medium flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-[#C93B2B]" />
                  {settings.authorLocation}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#8E8F96]">
                <span className="font-editorial-mono text-[10px] uppercase tracking-wider">
                  {isVi ? 'Chuyên Môn' : 'Specialty'}
                </span>
                <span className="text-[#111215] font-medium">{settings.authorRole}</span>
              </div>
            </div>
          </div>

          <div className="p-5 bg-[#FFFFFF] border border-[#E4E4DC] space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest font-editorial-sans text-[#111215]">
              {isVi ? 'Kênh Kết Nối Trực Tiếp' : 'Direct Channels'}
            </h3>
            <div className="space-y-2 text-xs font-editorial-sans">
              <a
                href={settings.socialLinks.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2 hover:bg-[#F4F4EE] text-[#585960] hover:text-[#111215] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <GithubIcon className="w-4 h-4" />
                  <span>{isVi ? 'Kho Mã Nguồn GitHub' : 'GitHub Repository'}</span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#8E8F96]" />
              </a>

              <a
                href={settings.socialLinks.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2 hover:bg-[#F4F4EE] text-[#585960] hover:text-[#111215] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <TwitterIcon className="w-4 h-4" />
                  <span>X / Twitter</span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#8E8F96]" />
              </a>

              <a
                href={settings.socialLinks.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2 hover:bg-[#F4F4EE] text-[#585960] hover:text-[#111215] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <LinkedinIcon className="w-4 h-4" />
                  <span>{isVi ? 'Hồ Sơ LinkedIn' : 'LinkedIn Profile'}</span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#8E8F96]" />
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-8 text-base sm:text-lg font-editorial-serif leading-[1.8] text-[#27282D]">
          {philosophyParagraphs.length > 0 && (
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215] mb-4">
                {about.philosophyTitle}
              </h2>
              {philosophyParagraphs.map((para, idx) => (
                <p key={idx} className="mb-4 last:mb-0">
                  {para}
                </p>
              ))}
            </div>
          )}

          {backgroundParagraphs.length > 0 && (
            <div className="border-t border-[#E4E4DC] pt-8">
              <h3 className="text-xl sm:text-2xl font-bold font-editorial-serif text-[#111215] mb-4">
                {about.backgroundTitle}
              </h3>
              {backgroundParagraphs.map((para, idx) => (
                <p key={idx} className="mb-4 last:mb-0">
                  {para}
                </p>
              ))}
            </div>
          )}

          {convictions.length > 0 && (
            <div className="border-t border-[#E4E4DC] pt-8 space-y-4">
              <h3 className="text-xl sm:text-2xl font-bold font-editorial-serif text-[#111215]">
                {about.convictionsTitle}
              </h3>
              <ul className="space-y-3 text-base text-[#27282D] list-none pl-0">
                {convictions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="text-[#C93B2B] font-bold font-editorial-mono text-sm pt-1">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>
                      <strong>{item.title}:</strong> {item.description}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {skills.length > 0 && (
        <section className="mb-16 border-t border-[#E4E4DC] pt-12">
          <h2 className="text-xs font-bold uppercase tracking-widest font-editorial-sans text-[#111215] mb-6 flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#C93B2B]" />
            <span>{isVi ? 'Năng Lực Kỹ Thuật & Công Cụ' : 'Technical Competencies & Instruments'}</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {skills.map((s, idx) => (
              <div key={idx} className="p-6 bg-[#FFFFFF] border border-[#E4E4DC]">
                <h3 className="text-sm font-bold font-editorial-sans text-[#111215] uppercase tracking-wider mb-4 border-b border-[#EDEDE6] pb-2">
                  {s.category}
                </h3>
                <ul className="space-y-2 text-xs font-editorial-mono text-[#585960]">
                  {s.items.map((item, itemIdx) => (
                    <li key={itemIdx} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-[#C93B2B]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {readingList.length > 0 && (
        <section className="mb-12 border-t border-[#E4E4DC] pt-12">
          <h2 className="text-xs font-bold uppercase tracking-widest font-editorial-sans text-[#111215] mb-6 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#C93B2B]" />
            <span>{isVi ? 'Tài Liệu Tham Khảo Nền Tảng' : 'Foundational Bibliography'}</span>
          </h2>

          <div className="divide-y divide-[#E4E4DC] border-t border-[#E4E4DC]">
            {readingList.map((book, idx) => (
              <div key={idx} className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-baseline">
                <div className="md:col-span-5">
                  <h3 className="text-base font-bold font-editorial-serif text-[#111215]">
                    {book.title}
                  </h3>
                  <span className="text-xs font-editorial-mono text-[#8E8F96]">
                    {book.author} {book.year ? `(${book.year})` : ''}
                  </span>
                </div>
                <div className="md:col-span-7">
                  <p className="text-sm font-editorial-serif text-[#585960]">
                    {book.note}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
