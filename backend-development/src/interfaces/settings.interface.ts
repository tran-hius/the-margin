export interface IAboutConviction {
  title: string;
  description: string;
}

export interface IAboutSkillGroup {
  category: string;
  items: string[];
}

export interface IAboutBookItem {
  title: string;
  author: string;
  year: string;
  note: string;
}

export interface IAboutProfile {
  subtitle: string;
  philosophyTitle: string;
  philosophyContent: string;
  backgroundTitle: string;
  backgroundContent: string;
  convictionsTitle: string;
  convictions: IAboutConviction[];
  skills: IAboutSkillGroup[];
  readingList: IAboutBookItem[];
}

export interface ISocialLinks {
  github: string;
  twitter: string;
  linkedin: string;
  substack: string;
  rss: string;
}

export interface ISeoSettings {
  defaultTitle: string;
  defaultDescription: string;
  ogImage: string;
}

export interface ISiteSettingsData {
  blogName: string;
  blogTagline: string;
  description: string;
  authorName: string;
  authorRole: string;
  authorBio: string;
  authorAvatar: string;
  authorLocation: string;
  newsletterHeadline: string;
  newsletterDescription: string;
  socialLinks: ISocialLinks;
  seo: ISeoSettings;
  about: IAboutProfile;
}

export interface ISiteSettingsProps extends ISiteSettingsData {
  updatedAt: Date;
}

export interface IUpdateSiteSettingsDto {
  blogName?: string;
  blogTagline?: string;
  description?: string;
  authorName?: string;
  authorRole?: string;
  authorBio?: string;
  authorAvatar?: string;
  authorLocation?: string;
  newsletterHeadline?: string;
  newsletterDescription?: string;
  socialLinks?: Partial<ISocialLinks>;
  seo?: Partial<ISeoSettings>;
  about?: Partial<IAboutProfile>;
}

export const DEFAULT_SITE_SETTINGS: ISiteSettingsData = {
  blogName: 'THE MARGIN',
  blogTagline:
    'Tạp chí kỹ thuật số độc lập về kiến trúc hệ thống phần mềm, nghệ thuật chữ và triết lý thiết kế tối giản.',
  description:
    'Các bài viết chuyên sâu và tiểu luận của Elena Vance về kiến trúc phần mềm, thiết kế giao diện, nghệ thuật chữ Thụy Sĩ (Swiss Typography) và kỹ nghệ chế tác số.',
  authorName: 'Elena Vance',
  authorRole: 'Kiến Trúc Sư Phần Mềm & Nghiên Cứu Nghệ Thuật Chữ',
  authorBio:
    'Thiết kế các hệ thống phân tán chịu lỗi cao vào ban ngày, đam mê lưới chữ (typographic grids) và tạp chí kỹ thuật số vào ban đêm. Cựu Kỹ sư trưởng (Staff Engineer) tại Monolith Labs.',
  authorAvatar:
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80',
  authorLocation: 'Zurich & TP. Hồ Chí Minh',
  newsletterHeadline: 'Bản Tin Chủ Nhật (The Sunday Marginalia)',
  newsletterDescription:
    'Bản tin định kỳ hai tuần một lần khám phá các mẫu kiến trúc hệ thống, tiểu luận nghệ thuật chữ và góc nhìn kỹ thuật chuyên sâu. Hoàn toàn không quảng cáo.',
  socialLinks: {
    github: 'https://github.com',
    twitter: 'https://x.com',
    linkedin: 'https://linkedin.com',
    substack: 'https://substack.com',
    rss: '/rss.xml',
  },
  seo: {
    defaultTitle: 'THE MARGIN — Modern Editorial Digital Journal',
    defaultDescription:
      'Essays on software architecture, design systems, Swiss typography, and intellectual craft.',
    ogImage:
      'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
  },
  about: {
    subtitle:
      'Kiến trúc sư phần mềm, nhà nghiên cứu độc lập và tác giả chuyên viết về hệ thống giao diện.',
    philosophyTitle: 'Triết Lý Đằng Sau The Margin',
    philosophyContent:
      'Tôi sáng lập The Margin như một sự phản biện trước tốc độ đào thải chóng mặt của xuất bản kỹ thuật số hiện đại. Hầu hết các trang blog kỹ thuật ngày nay hoặc chỉ là công cụ quảng cáo doanh nghiệp, hoặc là những luồng tin ngắn ngủi biến mất khỏi bộ nhớ thuật toán sau 48 giờ.\n\nTại đây, tôi coi việc viết lách không phải là tiếp thị, mà là một quá trình đúc kết tri thức. Khi một nguyên lý kiến trúc được ghi chép nghiêm cẩn, nó sẽ giữ nguyên giá trị hữu ích không chỉ trong vài tuần mà qua nhiều thập kỷ.',
    backgroundTitle: 'Hành Trình & Nền Tảng Chuyên Môn',
    backgroundContent:
      'Trong hơn một thập kỷ qua, tôi làm việc với vai trò Kiến trúc sư Hệ thống Chính (Principal Systems Architect) và Kỹ sư Trưởng (Staff Engineer) trong lĩnh vực lưu trữ phân tán và trình biên dịch giao diện. Công việc của tôi tập trung vào hệ thống nhật ký sự kiện thông lượng cao, cấu trúc dữ liệu kiểm chứng được và giao diện công thái học.\n\nTôi dành buổi sáng để đánh giá kiến trúc mã nguồn và buổi tối để nghiên cứu nghệ thuật in dập chữ nổi (letterpress) cùng các áp phích đồ họa Thụy Sĩ thập niên 1950–1960.',
    convictionsTitle: 'Nguyên Tắc Cốt Lõi',
    convictions: [
      {
        title: 'Sự tối giản đòi hỏi kỷ luật',
        description:
          'Mã nguồn đơn giản không phải là sự ngây thơ; đó là kết quả có chủ đích của việc cắt bỏ mọi tầng trừu tượng thừa thãi.',
      },
      {
        title: 'Nghệ thuật chữ chính là giao diện',
        description:
          '95% thông tin trên web là ngôn ngữ viết. Nếu nghệ thuật sắp chữ thiếu kỷ luật, sản phẩm đó đã thất bại.',
      },
      {
        title: 'Sự bền vững quan trọng hơn trào lưu',
        description:
          'Hãy làm chủ những nguyên lý bất biến — đại số quan hệ, máy trạng thái hữu hạn và phân cấp thị giác.',
      },
    ],
    skills: [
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
    ],
    readingList: [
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
    ],
  },
};
