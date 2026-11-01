import React from 'react';
import { ArrowUpRight, MapPin, BookOpen, Terminal } from 'lucide-react';
import { GithubIcon, TwitterIcon, LinkedinIcon } from '../../components/common/BrandIcons';
import { useBlog } from '../../context/BlogContext';
import { useLanguage } from '../../context/LanguageContext';

export const AboutPage: React.FC = () => {
  const { settings } = useBlog();
  const { language } = useLanguage();
  const isVi = language === 'vi';

  const skills = isVi
    ? [
        {
          category: 'Hệ Thống & Kiến Trúc',
          items: [
            'Hệ Thống Phân Tán (Distributed Systems)',
            'Kiến Trúc Hướng Sự Kiện (Event-Driven)',
            'PostgreSQL, MySQL & Redis',
            'Máy Trạng Thái Hữu Hạn (State Machines)',
            'Kafka / RabbitMQ',
          ],
        },
        {
          category: 'Giao Diện & Công Thái Học',
          items: [
            'TypeScript & Clean Architecture',
            'React & Chuẩn Web Hiện Đại',
            'Hệ Thống Thiết Kế Lưới Thụy Sĩ',
            'Tối Ưu Hiệu Năng & Core Web Vitals',
            'Nghệ Thuật Chữ & Bố Cục Số',
          ],
        },
        {
          category: 'Công Cụ & Kỷ Luật Kỹ Thuật',
          items: [
            'Docker, Nginx & Linux',
            'Git & Quy Trình CI/CD Tự Động',
            'Kiểm Thử Tự Động (Jest / Vitest)',
            'Neovim & Môi Trường Terminal',
            'Viết Kỹ Thuật & Tổng Hợp Hệ Thống',
          ],
        },
      ]
    : [
        {
          category: 'Systems & Architecture',
          items: [
            'Distributed Systems',
            'Event-Driven Architecture',
            'PostgreSQL & MySQL',
            'Finite State Machines',
            'Kafka / RabbitMQ',
          ],
        },
        {
          category: 'Frontend & Ergonomics',
          items: [
            'TypeScript',
            'React & Web Standards',
            'Swiss Design Systems',
            'Web Performance & Web Vitals',
            'Typography & Layout Engines',
          ],
        },
        {
          category: 'Tools & Discipline',
          items: [
            'Docker & Linux',
            'Git & CI/CD',
            'Jest / Vitest',
            'Neovim & Terminal Tooling',
            'Writing & Technical Synthesis',
          ],
        },
      ];

  const readingList = isVi
    ? [
        {
          title: 'Grid Systems in Graphic Design',
          author: 'Josef Müller-Brockmann',
          year: '1981',
          note: 'Tác phẩm kinh điển về kỷ luật nghệ thuật chữ và toán học bố cục trong thiết kế Thụy Sĩ.',
        },
        {
          title: 'Designing Data-Intensive Applications',
          author: 'Martin Kleppmann',
          year: '2017',
          note: 'Nền tảng cốt lõi về tính nhất quán phân tán, thuật toán đồng thuận và cơ chế lưu trữ dữ liệu.',
        },
        {
          title: 'The Elements of Typographic Style',
          author: 'Robert Bringhurst',
          year: '1992',
          note: 'Cẩm nang toàn diện về nhịp điệu, tỷ lệ và sự hài hòa thị giác trong văn bản xuất bản.',
        },
        {
          title: 'A Philosophy of Software Design',
          author: 'John Ousterhout',
          year: '2018',
          note: 'Phân tích sâu sắc về mô-đun chiều sâu và cách loại bỏ độ phức tạp ngẫu nhiên trong phần mềm.',
        },
      ]
    : [
        {
          title: 'Grid Systems in Graphic Design',
          author: 'Josef Müller-Brockmann',
          year: '1981',
          note: 'The definitive text on typographic discipline and compositional mathematics.',
        },
        {
          title: 'Designing Data-Intensive Applications',
          author: 'Martin Kleppmann',
          year: '2017',
          note: 'Essential foundations of distributed consistency, consensus, and storage engines.',
        },
        {
          title: 'The Elements of Typographic Style',
          author: 'Robert Bringhurst',
          year: '1992',
          note: 'The bible of rhythm, proportion, and visual harmony in prose.',
        },
        {
          title: 'A Philosophy of Software Design',
          author: 'John Ousterhout',
          year: '2018',
          note: 'Deep modules vs shallow modules, and the elimination of incidental complexity.',
        },
      ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="border-b border-[#111215] pb-6 mb-12">
        <span className="text-[10px] font-editorial-mono uppercase tracking-widest text-[#C93B2B] block mb-2">
          {isVi ? 'Chuyên Luận Tiểu Sử' : 'Biographical Monograph'}
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold font-editorial-serif text-[#111215] tracking-tight">
          {isVi ? `Về ${settings.authorName}` : `About ${settings.authorName}`}
        </h1>
        <p className="mt-2 text-base font-editorial-serif text-[#585960]">
          {isVi
            ? 'Kiến trúc sư phần mềm, nhà nghiên cứu độc lập và tác giả chuyên viết về hệ thống giao diện.'
            : 'Architect, independent researcher, and writer on interface systems.'}
        </p>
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
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold font-editorial-serif text-[#111215] mb-4">
              {isVi ? 'Triết Lý Đằng Sau The Margin' : 'The Philosophy Behind The Margin'}
            </h2>
            <p className="mb-4">
              {isVi
                ? 'Tôi sáng lập The Margin như một sự phản biện trước tốc độ đào thải chóng mặt của xuất bản kỹ thuật số hiện đại. Hầu hết các trang blog kỹ thuật ngày nay hoặc chỉ là công cụ quảng cáo doanh nghiệp, hoặc là những luồng tin ngắn ngủi biến mất khỏi bộ nhớ thuật toán sau 48 giờ.'
                : 'I founded The Margin as a reaction against the accelerated transience of modern digital publishing. Most engineering blogs exist either as corporate lead-generation collateral or as ephemeral social threads that vanish into algorithmic oblivion after forty-eight hours.'}
            </p>
            <p className="mb-4">
              {isVi
                ? 'Tại đây, tôi coi việc viết lách không phải là tiếp thị, mà là một quá trình đúc kết tri thức. Khi một nguyên lý kiến trúc được ghi chép nghiêm cẩn, nó sẽ giữ nguyên giá trị hữu ích không chỉ trong vài tuần mà qua nhiều thập kỷ.'
                : 'Here, I treat writing not as marketing, but as an act of synthesis. When an architectural invariant is documented with rigor, it should remain useful not for weeks, but for decades.'}
            </p>
          </div>

          <div className="border-t border-[#E4E4DC] pt-8">
            <h3 className="text-xl sm:text-2xl font-bold font-editorial-serif text-[#111215] mb-4">
              {isVi ? 'Hành Trình & Nền Tảng Chuyên Môn' : 'Background & Trajectory'}
            </h3>
            <p className="mb-4">
              {isVi
                ? 'Trong hơn một thập kỷ qua, tôi làm việc với vai trò Kiến trúc sư Hệ thống Chính (Principal Systems Architect) và Kỹ sư Trưởng (Staff Engineer) trong lĩnh vực lưu trữ phân tán và trình biên dịch giao diện. Công việc của tôi tập trung vào hệ thống nhật ký sự kiện thông lượng cao, cấu trúc dữ liệu kiểm chứng được và giao diện công thái học.'
                : 'Over the past decade, I have worked as a Principal Systems Architect and Staff Engineer across distributed storage engines and user interface compilers. My work has centered on high-throughput event logs, verifiable data structures, and the ergonomic interfaces that expose these systems to human practitioners.'}
            </p>
            <p>
              {isVi
                ? 'Tôi dành buổi sáng để đánh giá kiến trúc mã nguồn và buổi tối để nghiên cứu nghệ thuật in dập chữ nổi (letterpress) cùng các áp phích đồ họa Thụy Sĩ thập niên 1950–1960.'
                : 'I split my time between Zurich and San Francisco, spending mornings reviewing code and evenings studying physical letterpress typography and Swiss graphic posters from the 1950s and 60s.'}
            </p>
          </div>

          <div className="border-t border-[#E4E4DC] pt-8 space-y-4">
            <h3 className="text-xl sm:text-2xl font-bold font-editorial-serif text-[#111215]">
              {isVi ? 'Nguyên Tắc Cốt Lõi' : 'Guiding Convictions'}
            </h3>
            <ul className="space-y-3 text-base text-[#27282D] list-none pl-0">
              <li className="flex items-start gap-3">
                <span className="text-[#C93B2B] font-bold font-editorial-mono text-sm pt-1">01.</span>
                <span>
                  {isVi ? (
                    <>
                      <strong>Sự tối giản đòi hỏi kỷ luật:</strong> Mã nguồn đơn giản không phải là sự ngây thơ; đó là kết quả có chủ đích của việc cắt bỏ mọi tầng trừu tượng thừa thãi.
                    </>
                  ) : (
                    <>
                      <strong>Simplicity is hard won:</strong> Simple code is not naive; it is the deliberate output of pruning unneeded abstractions.
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-[#C93B2B] font-bold font-editorial-mono text-sm pt-1">02.</span>
                <span>
                  {isVi ? (
                    <>
                      <strong>Nghệ thuật chữ chính là giao diện:</strong> 95% thông tin trên web là ngôn ngữ viết. Nếu nghệ thuật sắp chữ thiếu kỷ luật, sản phẩm đó đã thất bại.
                    </>
                  ) : (
                    <>
                      <strong>Typography is interface:</strong> 95% of the information on the web is written language. If your typography is undisciplined, your product is broken.
                    </>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-[#C93B2B] font-bold font-editorial-mono text-sm pt-1">03.</span>
                <span>
                  {isVi ? (
                    <>
                      <strong>Sự bền vững quan trọng hơn trào lưu:</strong> Hãy làm chủ những nguyên lý bất biến — đại số quan hệ, máy trạng thái hữu hạn và phân cấp thị giác.
                    </>
                  ) : (
                    <>
                      <strong>Longevity over hype:</strong> Master the primitives that don’t change—relational algebra, state machines, and optical hierarchy.
                    </>
                  )}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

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
                  {book.author} ({book.year})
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
    </div>
  );
};
