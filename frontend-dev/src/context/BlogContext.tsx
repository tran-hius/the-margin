import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import type {
  BlogSettings,
  Category,
  Comment,
  CommentStatus,
  MediaItem,
  Post,
  PostStatus,
  Tag,
  ActivityItem,
} from '../types/blog';
import {
  initialCategories,
  initialComments,
  initialMedia,
  initialPosts,
  initialSettings,
  initialTags,
  initialActivities,
} from '../data/seedData';
import {
  apiClient,
  type BackendAdminProfile,
  type BackendCategory,
  type BackendPost,
  type BackendPostQueryParams,
  type BackendTag,
} from '../services/apiClient';
import { useLanguage, type Language } from './LanguageContext';

interface BlogContextValue {
  settings: BlogSettings;
  posts: Post[];
  categories: Category[];
  tags: Tag[];
  comments: Comment[];
  media: MediaItem[];
  activities: ActivityItem[];
  isAuthenticated: boolean;
  adminProfile: BackendAdminProfile | null;
  loginAdmin: (email: string, password: string) => Promise<void>;
  logoutAdmin: () => Promise<void>;
  updateAdminCredentials: (data: {
    currentPassword: string;
    email?: string;
    newPassword?: string;
  }) => Promise<BackendAdminProfile>;
  refreshDataFromApi: () => Promise<void>;
  fetchPostBySlug: (slug: string) => Promise<Post | null>;
  fetchPostById: (id: string) => Promise<Post | null>;
  fetchCategoryById: (id: string) => Promise<Category | null>;
  queryPublicPosts: (params: BackendPostQueryParams) => Promise<Post[]>;
  createPost: (
    post: Omit<Post, 'id' | 'views' | 'publishedAt' | 'updatedAt'>,
  ) => Post;
  updatePost: (id: string, post: Partial<Post>) => void;
  deletePost: (id: string) => void;
  togglePublishPost: (id: string) => void;
  bulkUpdatePosts: (
    ids: string[],
    action: 'publish' | 'draft' | 'delete',
  ) => void;
  incrementViews: (id: string) => void;
  createCategory: (category: Omit<Category, 'id'>) => Category;
  updateCategory: (id: string, category: Partial<Category>) => void;
  deleteCategory: (id: string) => boolean;
  createTag: (name: string) => Tag;
  updateTag: (id: string, name: string) => void;
  deleteTag: (id: string) => void;
  addComment: (comment: {
    postId: string;
    authorName: string;
    authorEmail: string;
    content: string;
  }) => Comment;
  updateCommentStatus: (id: string, status: CommentStatus) => void;
  deleteComment: (id: string) => void;
  addMedia: (media: Omit<MediaItem, 'id' | 'createdAt'>) => MediaItem;
  uploadMediaFile: (file: File, customName?: string) => Promise<MediaItem>;
  deleteMedia: (id: string) => void;
  updateSettings: (newSettings: Partial<BlogSettings>) => Promise<void>;
  resetToSampleData: () => void;
}

const STORAGE_KEY = 'vibe_editorial_journal_storage_v1';

const BlogContext = createContext<BlogContextValue | undefined>(undefined);

function estimateReadingTime(content: string, lang: Language = 'vi'): string {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return lang === 'vi' ? `${minutes} phút đọc` : `${minutes} min read`;
}

const VI_SETTINGS_OVERRIDES: Partial<BlogSettings> = {
  blogTagline:
    'Tạp chí kỹ thuật số độc lập về kiến trúc hệ thống phần mềm, nghệ thuật chữ và triết lý thiết kế tối giản.',
  description:
    'Các bài viết chuyên sâu và tiểu luận của Elena Vance về kiến trúc phần mềm, thiết kế giao diện, nghệ thuật chữ Thụy Sĩ (Swiss Typography) và kỹ nghệ chế tác số.',
  authorRole: 'Kiến Trúc Sư Phần Mềm & Nghiên Cứu Nghệ Thuật Chữ',
  authorBio:
    'Thiết kế các hệ thống phân tán chịu lỗi cao vào ban ngày, đam mê lưới chữ (typographic grids) và tạp chí kỹ thuật số vào ban đêm. Cựu Kỹ sư trưởng (Staff Engineer) tại Monolith Labs.',
  authorLocation: 'Zurich & TP. Hồ Chí Minh',
  newsletterHeadline: 'Bản Tin Chủ Nhật (The Sunday Marginalia)',
  newsletterDescription:
    'Bản tin định kỳ hai tuần một lần khám phá các mẫu kiến trúc hệ thống, tiểu luận nghệ thuật chữ và góc nhìn kỹ thuật chuyên sâu. Hoàn toàn không quảng cáo.',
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

function normalizeSettings(partial?: Partial<BlogSettings> | null): BlogSettings {
  if (!partial) return initialSettings;
  return {
    ...initialSettings,
    ...partial,
    socialLinks: {
      ...initialSettings.socialLinks,
      ...(partial.socialLinks ?? {}),
    },
    seo: {
      ...initialSettings.seo,
      ...(partial.seo ?? {}),
    },
    about: {
      ...initialSettings.about,
      ...(partial.about ?? {}),
      convictions:
        partial.about?.convictions ?? initialSettings.about.convictions,
      skills: partial.about?.skills ?? initialSettings.about.skills,
      readingList:
        partial.about?.readingList ?? initialSettings.about.readingList,
    },
  };
}

const VI_CATEGORY_MAP: Record<string, { name: string; description: string }> = {
  'systems-architecture': {
    name: 'Hệ Thống & Kiến Trúc',
    description:
      'Các bất biến phân tán, cơ chế lưu trữ dữ liệu và kỹ nghệ xây dựng phần mềm bền vững.',
  },
  'design-typography': {
    name: 'Thiết Kế & Nghệ Thuật Chữ',
    description:
      'Hệ thống lưới Thụy Sĩ (Swiss Grid), nhịp điệu thị giác và giao diện biên tập tối giản.',
  },
  'design-and-systems': {
    name: 'Thiết Kế & Hệ Thống',
    description:
      'Giao điểm giữa hệ thống lưới Thụy Sĩ, công thái học kỹ thuật số và giao diện người dùng bền vững.',
  },
  'essays-philosophy': {
    name: 'Tiểu Luận & Triết Lý',
    description:
      'Những suy ngẫm dài hạn về công nghệ, tính chủ thể và các công cụ tĩnh lặng.',
  },
  'essays-and-philosophy': {
    name: 'Tiểu Luận & Triết Lý',
    description:
      'Suy ngẫm về sự tập trung, không gian làm việc tri thức hiện đại, thói quen đọc và sự tiết chế.',
  },
  'software-craft': {
    name: 'Kỹ Nghệ Phần Mềm',
    description:
      'Lập trình kỷ luật, kiến trúc mô-đun và triết lý xây dựng phần mềm trường tồn với thời gian.',
  },
  architecture: {
    name: 'Kiến Trúc Phần Mềm',
    description:
      'Phân tích chuyên sâu về máy trạng thái (State Machines), luồng sự kiện và hệ thống Backend độ tin cậy cao.',
  },
};

const VI_TAG_MAP: Record<string, string> = {
  architecture: 'Kiến Trúc',
  typography: 'Nghệ Thuật Chữ',
  typescript: 'TypeScript',
  mysql: 'MySQL',
  'swiss-design': 'Thiết Kế Thụy Sĩ',
  'swiss design': 'Thiết Kế Thụy Sĩ',
  simplicity: 'Sự Tối Giản',
  frontend: 'Giao Diện (Frontend)',
  'reading-notes': 'Ghi Chép Đọc Sách',
  'reading notes': 'Ghi Chép Đọc Sách',
  'software-craft': 'Kỹ Nghệ Phần Mềm',
  'software craft': 'Kỹ Nghệ Phần Mềm',
  'essays & philosophy': 'Tiểu Luận & Triết Lý',
};

const VI_POST_MAP: Record<
  string,
  { title: string; subtitle: string; content: string; coverCaption?: string }
> = {
  'the-geometry-of-restraint': {
    title:
      'Hình Học Của Sự Tiết Chế: Vì Sao Lưới Thụy Sĩ Vượt Thời Gian Trước Mọi Xu Hướng Giao Diện',
    subtitle:
      'Cách các tỷ lệ toán học, đường kẻ mảnh (hairlines) và phân cấp chữ tạo nên những ấn phẩm kỹ thuật số không bao giờ lỗi thời.',
    coverCaption: 'Bộ sưu tập bản in lưu trữ tại Bảo tàng Thiết kế Zürich.',
    content: `## Kỷ Luật Của Hệ Thống Lưới (The Grid)

Khi Josef Müller-Brockmann hệ thống hóa lưới mô-đun tại Trường Nghệ thuật Ứng dụng Zürich vào cuối thập niên 1950, ông không đơn thuần sắp xếp các con chữ chì trên mặt giấy. Ông đang thực hiện một cuộc phản kháng tĩnh lặng chống lại sự hỗn loạn của trang trí rườm rà. Mục tiêu cốt lõi là sự mạch lạc — một ngôn ngữ thị giác biết lùi lại phía sau để tư duy và nội dung chiếm lĩnh vị trí trung tâm.

Bảy mươi năm sau, các công cụ tạo sinh ngày nay sản xuất hàng loạt thẻ màu chuyển sắc (gradient cards), đổ bóng nổi và nhiễu thị giác chỉ trong vài mili-giây. Màn hình của chúng ta đang ngập trong sự dư thừa trang trí.

### Sự Lạm Dụng Của Những Khung Thẻ (Cards) Vô Nghĩa

Trong thiết kế giao diện đương đại, hầu hết các bố cục mặc định đều là sự kế thừa thiếu suy xét:
1. Mọi mẩu thông tin đều bị nhốt trong một hình chữ nhật bo góc có đổ bóng.
2. Mọi tiêu đề đều đòi hỏi một biểu tượng trang trí đi kèm trong khung màu pastel.
3. Mọi nút bấm đều cố mô phỏng chiều sâu vật lý không hề tồn tại.

> "Hệ thống lưới là một phương tiện hỗ trợ, không phải một sự áp đặt cứng nhắc. Nó cho phép nhiều cách ứng dụng khác nhau và mỗi nhà thiết kế có thể tìm ra giải pháp phù hợp với phong cách riêng. Nhưng sử dụng lưới là một nghệ thuật đòi hỏi sự rèn luyện kỷ luật."
> — Josef Müller-Brockmann, *Hệ Thống Lưới Trong Thiết Kế Đồ Họa*

### Độ Rộng Dòng Chữ Và Nhịp Điệu Đọc

Đọc văn bản trên màn hình mật độ điểm ảnh cao thực chất là một quá trình tiêu tốn năng lượng nhận thức. Khi độ dài một dòng vượt quá 75 đến 80 ký tự, mắt người đọc sẽ khó tìm lại điểm đầu của dòng tiếp theo. Bằng cách neo độ rộng cột văn bản ở mức khoảng 65 ký tự kết hợp với đường lưới cơ sở (baseline grid) kỷ luật, chúng ta trả lại sự tôn nghiêm cho trải nghiệm đọc.

\`\`\`css
.editorial-measure {
  max-width: 68ch;
  font-family: var(--font-serif);
  font-size: 1.1875rem;
  line-height: 1.75;
}
\`\`\`

### Đường Kẻ Mảnh (Hairlines) Thay Vì Đổ Bóng

Khi các mẫu giao diện hiện đại tìm đến hiệu ứng làm mờ 32px, thiết kế Thụy Sĩ chỉ cần một đường kẻ mảnh 1px màu xám xương (\`#E4E4DC\`). Nó tạo ra sự phân chia cấu trúc dứt khoát, khiêm nhường và vững chãi mà không gây xao nhãng thị giác.`,
  },
  'geometry-of-restraint-swiss-typography-modern-ui': {
    title:
      'Hình Học Của Sự Tiết Chế: Nghệ Thuật Chữ Thụy Sĩ Trong Kỷ Nguyên Bội Thực Thị Giác',
    subtitle:
      'Vì sao hệ thống lưới kỷ luật của Josef Müller-Brockmann lại có giá trị sống còn ở hiện tại hơn cả thời kỳ bình minh của ngành in ấn hiện đại.',
    coverCaption: 'Bộ sưu tập bản in lưu trữ tại Bảo tàng Thiết kế Zürich.',
    content: `## Kỷ Luật Của Hệ Thống Lưới (The Grid)

Khi Josef Müller-Brockmann hệ thống hóa lưới mô-đun tại Zürich vào cuối thập niên 1950, mục tiêu tối thượng là sự mạch lạc của tư duy — một ngôn ngữ thị giác biết nhường chỗ cho nội dung lên tiếng.

### Sự Lạm Dụng Của Những Khung Thẻ Vô Nghĩa

1. Mọi mẩu thông tin đều bị đóng khung trong những thẻ bo góc.
2. Mọi tiêu đề đều đi kèm biểu tượng trang trí dư thừa.
3. Mọi nút bấm đều lạm dụng đổ bóng giả tạo.

> "Hệ thống lưới là một phương tiện hỗ trợ, không phải một sự bảo chứng tự động. Sử dụng lưới là một nghệ thuật đòi hỏi sự rèn luyện kỷ luật." — Josef Müller-Brockmann`,
  },
  'designing-layered-backend-systems': {
    title:
      'Thiết Kế Hệ Thống Backend Phân Tầng Với Clean Architecture Và TypeScript',
    subtitle:
      'Tách biệt thực thể nghiệp vụ (Entities), tầng truy xuất dữ liệu (Repositories) và bộ nhớ đệm (Redis Cache) để hệ thống luôn dễ kiểm thử và mở rộng.',
    coverCaption: 'Kiến trúc phân tầng rõ ràng trong hệ thống phần mềm.',
    content: `## Nguyên Lý Phân Tách Trách Nhiệm (Separation of Concerns)

Một hệ thống Backend chuẩn mực trong môi trường Production không bao giờ trộn lẫn chi tiết giao thức HTTP với các câu lệnh truy vấn cơ sở dữ liệu. Khi tầng Controller trực tiếp thao tác với dữ liệu SQL, mọi thay đổi nhỏ ở cấu trúc bảng đều làm gãy vỡ hợp đồng giao tiếp API.

### Ranh Giới Kiến Trúc 4 Tầng

1. **Tầng Giao Tiếp (Controllers & Middlewares)**: Kiểm tra tính hợp lệ của dữ liệu đầu vào bằng Zod và chuẩn hóa cấu trúc phản hồi JSON.
2. **Tầng Dịch Vụ Ứng Dụng (Application Services)**: Điều phối luồng nghiệp vụ, chiến lược bộ nhớ đệm Cache-Aside với Redis và quản lý giao dịch (Transactions).
3. **Tầng Nghiệp Vụ Lõi (Domain Entities & Interfaces)**: Chứa các thực thể TypeScript thuần túy và hợp đồng giao tiếp, hoàn toàn độc lập với cơ sở hạ tầng.
4. **Tầng Truy Xuất Dữ Liệu (Repositories)**: Thực thi các câu lệnh SQL tham số hóa (Prepared Statements) an toàn trên MySQL Connection Pool.

\`\`\`typescript
export interface IPostRepository {
  findBySlug(slug: string, onlyPublished?: boolean): Promise<Post | null>;
}
\`\`\`

Bằng cách cô lập các giao dịch MySQL (Transactions) và cơ chế xóa bộ nhớ đệm Redis (Cache Invalidation) đằng sau các ranh giới rõ ràng, hệ thống có thể mở rộng một cách ổn định, an toàn và cực kỳ dễ kiểm thử.`,
  },
  'state-machines-as-source-of-truth': {
    title:
      'Máy Trạng Thái Hữu Hạn (Finite State Machines): Kiến Trúc Chống Lại Sự Hỗn Loạn',
    subtitle:
      'Việc lạm dụng các biến cờ Boolean rời rạc trong quản lý trạng thái giao diện chính là nguồn cơn của những lỗi khó tìm nhất.',
    coverCaption: 'Kiến trúc bảng mạch logic mật độ cao.',
    content: `## Sự Bùng Nổ Của Các Biến Cờ Boolean Ngầm Định

Mọi ứng dụng phức tạp đều bắt đầu một cách vô hại. Bạn có một thực thể đang tải, đã tải xong hoặc gặp lỗi. Bạn tạo ra ba biến boolean: \`isLoading\`, \`isSuccess\` và \`isError\`.

Hai tuần sau, yêu cầu nghiệp vụ thay đổi:
- Điều gì xảy ra nếu người dùng hủy yêu cầu giữa chừng? Bạn thêm \`isCancelled\`.
- Điều gì xảy ra nếu dữ liệu cũ đang được làm mới ngầm? Bạn thêm \`isRefreshing\`.

Đột nhiên thành phần giao diện của bạn có 5 biến boolean ($2^5 = 32$ tổ hợp trạng thái), nhưng thực tế chỉ 4 trạng thái là hợp lệ về mặt logic. 28 tổ hợp còn lại là những "trạng thái ma" chờ đợi để làm sập giao diện của bạn.

### Mô Hình Hóa Trạng Thái Tường Minh

Máy trạng thái hữu hạn (Finite State Machine) biến các tổ hợp boolean ngầm định thành một đồ thị chuyển tiếp tường minh. Không còn các biến cờ rời rạc; chỉ có một tập hợp hữu hạn các trạng thái và các bước chuyển hợp lệ giữa chúng.

\`\`\`typescript
type FetchState<T> =
  | { status: 'idle' }
  | { status: 'loading'; initiatedAt: number }
  | { status: 'success'; data: T; updatedAt: number }
  | { status: 'failure'; error: Error; retryCount: number };
\`\`\`

### Giá Trị Bền Vững Qua Mọi Trào Lưu Framework

Khi bạn kiến trúc hệ thống xoay quanh các bước chuyển trạng thái tường minh:
1. **Kiểm thử tất định (Deterministic Testing)**: Bạn kiểm thử các bước chuyển trạng thái thay vì kiểm thử các lần render ngẫu nhiên.
2. **Triệt tiêu lỗi hiển thị**: Không bao giờ xảy ra tình trạng vừa hiện thông báo lỗi vừa quay vòng chờ tải dữ liệu cùng lúc.
3. **Dễ dàng tiếp cận**: Kỹ sư mới có thể nhìn vào sơ đồ trạng thái và hiểu toàn bộ luồng nghiệp vụ chỉ trong 10 phút.`,
  },
  'the-lost-art-of-the-digital-garden': {
    title:
      'Nghệ Thuật Đã Mất Của Khu Vườn Kỹ Thuật Số: Đi Ngược Lại Dòng Chảy Thuật Toán',
    subtitle:
      'Vì sao các bảng tin sắp xếp theo thời gian thực luôn cổ súy cho những phản ứng bề nổi, và cách "khu vườn số" nuôi dưỡng tư duy chiều sâu.',
    coverCaption: 'Sương sớm xuyên qua tán rừng tuyết tùng tĩnh lặng.',
    content: `## Dòng Chảy Tin Tức (Streams) Và Khu Vườn Kỹ Thuật Số (Digital Gardens)

Internet hiện đại được tổ chức xoay quanh các "Dòng chảy" (The Stream): bảng tin mạng xã hội, kênh chat thời gian thực và luồng gợi ý thuật toán. Dòng chảy đối xử với thông tin như một vòi rồng: những gì vừa xảy ra 15 phút trước được coi trọng hơn gấp bội so với những gì được viết cách đây 3 năm, bất kể giá trị nội tại.

Ngược lại, hình ảnh ẩn dụ về **Khu Vườn Kỹ Thuật Số (Digital Garden)** mang đến một khoảng lặng tri thức.

> "Một khu vườn không bao giờ hoàn tất. Viết trong một khu vườn là chấp nhận rằng các ý tưởng sẽ lớn lên và trưởng thành cùng với tác giả."

### Cách Tôi Chăm Sóc Tạp Chí Này

Khi ngồi xuống viết cho *The Margin*, tôi luôn tuân thủ ba nguyên tắc cá nhân:
1. **Không bao giờ viết để chiều lòng thuật toán**: Nếu một bài tiểu luận không còn giá trị đọc lại sau ba năm nữa, tôi sẽ không xuất bản nó.
2. **Ưu tiên dẫn chứng hơn nhận định suông**: Mọi luận điểm mạnh mẽ đều phải đứng trên nền tảng của bằng chứng kỹ thuật có thể kiểm chứng.
3. **Giữ cho giao diện luôn tĩnh lặng**: Không cửa sổ bật lên làm phiền, không biểu ngữ quảng cáo nhấp nháy và không bộ đếm lượt thích kích thích dopamine ảo.`,
  },
  'the-monochrome-palette-in-modern-interfaces': {
    title:
      'Ghi Chép Về Bảng Màu Đơn Sắc: Sự Hài Hòa Thị Giác Không Cần Đa Sắc Độ',
    subtitle:
      'Cách làm việc với các sắc độ đen mực in, trắng giấy báo và xám ấm giúp mài sắc khả năng cảm nhận phân cấp không gian của bạn.',
    coverCaption: 'Nghiên cứu biên tập với các mẫu chữ cổ điển.',
    content: `## Thang Độ Sáng (Value Scale) Là Nền Tảng

Khi một nhà thiết kế mở công cụ vẽ và lập tức chọn bốn màu sắc rực rỡ, họ thường đang dùng màu sắc để bù đắp cho sự yếu kém trong phân cấp độ tương phản. Nếu một giao diện không thể hiểu được ở chế độ thang độ xám (grayscale), không một màu tím neon nào có thể cứu vãn sự rối rắm bên dưới.

### Bốn Sắc Độ Cốt Lõi Của Mực In Biên Tập

* **Mực Chính (Base Ink)**: \`#111215\` (sắc đen carbon đậm với độ ấm vi mô)
* **Mực Phụ (Secondary Ink)**: \`#585960\` (màu chì trầm cho thông tin phụ, thời gian và chú thích ảnh)
* **Đường Kẻ Mảnh (Hairline Rule)**: \`#E4E4DC\` (đường kẻ màu xám xương tạo cấu trúc mà không gây xao nhãng)
* **Giấy Nền (Canvas Paper)**: \`#FBFBF9\` (tông màu giấy in báo giúp giảm mỏi mắt khi đọc các bài viết dài hàng giờ liền)

Khi bạn giới hạn bảng màu trong bốn sắc độ này, phân cấp thị giác sẽ trở thành bài toán thuần túy của tỷ lệ, độ đậm nhạt và khoảng trống âm (negative space).`,
  },
  'event-driven-invariants-in-distributed-cores': {
    title:
      'Bất Biến Hướng Sự Kiện: Bảo Vệ Tính Nhất Quán Khi Mạng Phân Tán Bị Phân Mảnh',
    subtitle:
      'Khi các giao dịch phân tán toàn cục là bất khả thi, điều phối sự kiện đòi hỏi tính lũy đẳng (idempotency) chặt chẽ về mặt toán học.',
    coverCaption: 'Hệ thống máy chủ độ sẵn sàng cao trong trung tâm dữ liệu.',
    content: `## Ảo Tưởng Về Giao Nhận Chính Xác Một Lần (Exactly-Once Delivery)

Trong các hệ thống nguyên khối (Monolithic), tính nhất quán đạt được dễ dàng nhờ giao dịch ACID. Nhưng khi tải lượng vượt qua ranh giới của một máy chủ vật lý, định lý CAP đặt ra giới hạn không thể tránh khỏi.

"Giao nhận chính xác một lần" thực chất là sự kết hợp giữa cơ chế gửi *ít nhất một lần (at-least-once)* và **xử lý tiêu thụ lũy đẳng (idempotent consumer)** thông qua khóa định danh sự kiện duy nhất (\`eventId\`).`,
  },
  'crafting-offline-first-local-first-data-layers': {
    title:
      'Bản Nháp: Kiến Trúc Ứng Dụng Web Ưu Tiên Dữ Liệu Cục Bộ (Local-First)',
    subtitle:
      'Khám phá cấu trúc dữ liệu tự hợp nhất không xung đột (CRDTs), cập nhật giao diện tức thì (Optimistic UI) và độ bền dữ liệu ngoại tuyến.',
    coverCaption: 'Mô phỏng luồng mã nhị phân.',
    content: `## Nguyên Lý Phần Mềm Local-First

Bài viết nháp khám phá cấu trúc dữ liệu CRDTs, SQLite biên dịch sang WebAssembly qua OPFS, và cách giúp ứng dụng web phản hồi tức thì bằng cách coi thiết bị của người dùng là cơ sở dữ liệu chính thay vì chỉ là bộ nhớ đệm tạm thời.`,
  },
};

const VI_COMMENT_MAP: Record<string, string> = {
  'com-1':
    'Phân tích về sự lạm dụng các khung thẻ (Card) thực sự rất xác đáng. Nhiều giao diện ngày nay đóng khung mọi đoạn văn bản chỉ vì thư viện UI có sẵn component `<Card>`, chứ không phải vì cấu trúc thông tin thực sự cần sự tách biệt đó.',
  'com-2':
    'Chắc chắn Josef Müller-Brockmann sẽ rất tâm đắc khi thấy các nguyên lý lưới Thụy Sĩ được ứng dụng chuẩn mực vào web hiện đại. Rất mong tác giả viết thêm một bài chuyên sâu về cách căn chỉnh đường lưới cơ sở (baseline grid) bằng CSS.',
  'com-3':
    'Đội ngũ của chúng tôi đã giảm được hơn 80% cảnh báo lỗi trên môi trường Production sau khi chuyển luồng thanh toán từ 7 biến cờ boolean rời rạc sang mô hình Máy trạng thái hữu hạn (State Machine). Bài viết cực kỳ giá trị!',
  'com-4':
    'Văn phong rất mạch lạc và sâu sắc. Tôi đã đăng ký nhận Bản Tin Chủ Nhật ngay lập tức. Thật dễ chịu khi đọc một tạp chí kỹ thuật nghiêm túc mà không chạy theo thuật toán câu tương tác.',
};

const VI_ACTIVITY_MAP: Record<string, { title: string; description: string }> = {
  'act-1': {
    title: 'Đã xuất bản bài viết',
    description:
      'Đã xuất bản "Hình Học Của Sự Tiết Chế: Vì Sao Lưới Thụy Sĩ Vượt Thời Gian"',
  },
  'act-2': {
    title: 'Đã duyệt bình luận mới',
    description:
      'Sophia Lin đã bình luận tại bài "Hình Học Của Sự Tiết Chế"',
  },
  'act-3': {
    title: 'Đã tạo bản nháp mới',
    description:
      'Bắt đầu soạn thảo "Kiến Trúc Ứng Dụng Web Ưu Tiên Dữ Liệu Cục Bộ (Local-First)"',
  },
  'act-4': {
    title: 'Đã cập nhật cài đặt tạp chí',
    description: 'Cập nhật lịch gửi bản tin và thông tin tiểu sử tác giả',
  },
};

const clientTranslationCache = new Map<string, string>();
const CLIENT_VI_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

async function translateClientText(
  text: string,
  targetLang: Language,
): Promise<string> {
  if (!text || !text.trim()) return text;
  const isVi = CLIENT_VI_REGEX.test(text);
  if (targetLang === 'vi' && isVi) return text;
  if (targetLang === 'en' && !isVi) return text;

  const key = `${targetLang}::${text}`;
  const cached = clientTranslationCache.get(key);
  if (cached) return cached;

  try {
    const sourceLang = targetLang === 'en' ? 'vi' : 'en';
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(
        text,
      )}`,
    );
    if (!res.ok) return text;
    const json = (await res.json()) as unknown[];
    const sentences = Array.isArray(json?.[0]) ? (json[0] as unknown[]) : [];
    const translated = sentences
      .map((s) => (Array.isArray(s) && typeof s[0] === 'string' ? s[0] : ''))
      .join('');
    if (translated.trim()) {
      clientTranslationCache.set(key, translated);
      return translated;
    }
  } catch {
    // ignore network errors
  }
  return text;
}

export const BlogProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { language } = useLanguage();
  apiClient.setLanguage(language);

  const [isLoaded, setIsLoaded] = useState(false);
  const [rawSettings, setSettings] = useState<BlogSettings>(initialSettings);
  const [dynamicSettings, setDynamicSettings] = useState<Partial<BlogSettings>>(
    {},
  );

  const baseSettings: BlogSettings = useMemo(() => {
    const safeRaw = normalizeSettings(rawSettings);
    const viAbout = VI_SETTINGS_OVERRIDES.about!;
    const enAbout = initialSettings.about;

    if (language === 'vi') {
      return {
        ...safeRaw,
        blogTagline:
          safeRaw.blogTagline === initialSettings.blogTagline
            ? (VI_SETTINGS_OVERRIDES.blogTagline ?? safeRaw.blogTagline)
            : safeRaw.blogTagline,
        description:
          safeRaw.description === initialSettings.description
            ? (VI_SETTINGS_OVERRIDES.description ?? safeRaw.description)
            : safeRaw.description,
        authorRole:
          safeRaw.authorRole === initialSettings.authorRole
            ? (VI_SETTINGS_OVERRIDES.authorRole ?? safeRaw.authorRole)
            : safeRaw.authorRole,
        authorBio:
          safeRaw.authorBio === initialSettings.authorBio
            ? (VI_SETTINGS_OVERRIDES.authorBio ?? safeRaw.authorBio)
            : safeRaw.authorBio,
        authorLocation:
          safeRaw.authorLocation === initialSettings.authorLocation
            ? (VI_SETTINGS_OVERRIDES.authorLocation ?? safeRaw.authorLocation)
            : safeRaw.authorLocation,
        newsletterHeadline:
          safeRaw.newsletterHeadline === initialSettings.newsletterHeadline
            ? (VI_SETTINGS_OVERRIDES.newsletterHeadline ??
              safeRaw.newsletterHeadline)
            : safeRaw.newsletterHeadline,
        newsletterDescription:
          safeRaw.newsletterDescription ===
          initialSettings.newsletterDescription
            ? (VI_SETTINGS_OVERRIDES.newsletterDescription ??
              safeRaw.newsletterDescription)
            : safeRaw.newsletterDescription,
        about: {
          ...safeRaw.about,
          subtitle:
            safeRaw.about.subtitle === enAbout.subtitle
              ? viAbout.subtitle
              : safeRaw.about.subtitle,
          philosophyTitle:
            safeRaw.about.philosophyTitle === enAbout.philosophyTitle
              ? viAbout.philosophyTitle
              : safeRaw.about.philosophyTitle,
          philosophyContent:
            safeRaw.about.philosophyContent === enAbout.philosophyContent
              ? viAbout.philosophyContent
              : safeRaw.about.philosophyContent,
          backgroundTitle:
            safeRaw.about.backgroundTitle === enAbout.backgroundTitle
              ? viAbout.backgroundTitle
              : safeRaw.about.backgroundTitle,
          backgroundContent:
            safeRaw.about.backgroundContent === enAbout.backgroundContent
              ? viAbout.backgroundContent
              : safeRaw.about.backgroundContent,
          convictionsTitle:
            safeRaw.about.convictionsTitle === enAbout.convictionsTitle
              ? viAbout.convictionsTitle
              : safeRaw.about.convictionsTitle,
          convictions:
            JSON.stringify(safeRaw.about.convictions) ===
            JSON.stringify(enAbout.convictions)
              ? viAbout.convictions
              : safeRaw.about.convictions,
          skills:
            JSON.stringify(safeRaw.about.skills) ===
            JSON.stringify(enAbout.skills)
              ? viAbout.skills
              : safeRaw.about.skills,
          readingList:
            JSON.stringify(safeRaw.about.readingList) ===
            JSON.stringify(enAbout.readingList)
              ? viAbout.readingList
              : safeRaw.about.readingList,
        },
      };
    }

    // language === 'en': Map known VI defaults back to English defaults immediately
    return {
      ...safeRaw,
      blogTagline:
        safeRaw.blogTagline === VI_SETTINGS_OVERRIDES.blogTagline
          ? initialSettings.blogTagline
          : safeRaw.blogTagline,
      description:
        safeRaw.description === VI_SETTINGS_OVERRIDES.description
          ? initialSettings.description
          : safeRaw.description,
      authorRole:
        safeRaw.authorRole === VI_SETTINGS_OVERRIDES.authorRole
          ? initialSettings.authorRole
          : safeRaw.authorRole,
      authorBio:
        safeRaw.authorBio === VI_SETTINGS_OVERRIDES.authorBio
          ? initialSettings.authorBio
          : safeRaw.authorBio,
      authorLocation:
        safeRaw.authorLocation === VI_SETTINGS_OVERRIDES.authorLocation
          ? initialSettings.authorLocation
          : safeRaw.authorLocation,
      newsletterHeadline:
        safeRaw.newsletterHeadline ===
        VI_SETTINGS_OVERRIDES.newsletterHeadline
          ? initialSettings.newsletterHeadline
          : safeRaw.newsletterHeadline,
      newsletterDescription:
        safeRaw.newsletterDescription ===
        VI_SETTINGS_OVERRIDES.newsletterDescription
          ? initialSettings.newsletterDescription
          : safeRaw.newsletterDescription,
      about: {
        ...safeRaw.about,
        subtitle:
          safeRaw.about.subtitle === viAbout.subtitle
            ? enAbout.subtitle
            : safeRaw.about.subtitle,
        philosophyTitle:
          safeRaw.about.philosophyTitle === viAbout.philosophyTitle
            ? enAbout.philosophyTitle
            : safeRaw.about.philosophyTitle,
        philosophyContent:
          safeRaw.about.philosophyContent === viAbout.philosophyContent
            ? enAbout.philosophyContent
            : safeRaw.about.philosophyContent,
        backgroundTitle:
          safeRaw.about.backgroundTitle === viAbout.backgroundTitle
            ? enAbout.backgroundTitle
            : safeRaw.about.backgroundTitle,
        backgroundContent:
          safeRaw.about.backgroundContent === viAbout.backgroundContent
            ? enAbout.backgroundContent
            : safeRaw.about.backgroundContent,
        convictionsTitle:
          safeRaw.about.convictionsTitle === viAbout.convictionsTitle
            ? enAbout.convictionsTitle
            : safeRaw.about.convictionsTitle,
        convictions:
          JSON.stringify(safeRaw.about.convictions) ===
          JSON.stringify(viAbout.convictions)
            ? enAbout.convictions
            : safeRaw.about.convictions,
        skills:
          JSON.stringify(safeRaw.about.skills) ===
          JSON.stringify(viAbout.skills)
            ? enAbout.skills
            : safeRaw.about.skills,
        readingList:
          JSON.stringify(safeRaw.about.readingList) ===
          JSON.stringify(viAbout.readingList)
            ? enAbout.readingList
            : safeRaw.about.readingList,
      },
    };
  }, [rawSettings, language]);

  // Dynamically translate any user-customized settings fields (EN <-> VI)
  useEffect(() => {
    let cancelled = false;
    const fields: (keyof Pick<
      BlogSettings,
      | 'blogTagline'
      | 'description'
      | 'authorRole'
      | 'authorBio'
      | 'authorLocation'
      | 'newsletterHeadline'
      | 'newsletterDescription'
    >)[] = [
      'blogTagline',
      'description',
      'authorRole',
      'authorBio',
      'authorLocation',
      'newsletterHeadline',
      'newsletterDescription',
    ];

    void (async () => {
      const updates: Partial<BlogSettings> = {};
      await Promise.all(
        fields.map(async (f) => {
          const val = baseSettings[f];
          if (typeof val === 'string' && val.trim()) {
            const translated = await translateClientText(val, language);
            if (translated !== val) {
              updates[f] = translated;
            }
          }
        }),
      );

      const ab = baseSettings.about;
      const [
        tSubtitle,
        tPhilTitle,
        tPhilContent,
        tBgTitle,
        tBgContent,
        tConvTitle,
        tConvictions,
        tSkills,
        tReadingList,
      ] = await Promise.all([
        translateClientText(ab.subtitle, language),
        translateClientText(ab.philosophyTitle, language),
        translateClientText(ab.philosophyContent, language),
        translateClientText(ab.backgroundTitle, language),
        translateClientText(ab.backgroundContent, language),
        translateClientText(ab.convictionsTitle, language),
        Promise.all(
          ab.convictions.map(async (c) => ({
            title: await translateClientText(c.title, language),
            description: await translateClientText(c.description, language),
          })),
        ),
        Promise.all(
          ab.skills.map(async (s) => ({
            category: await translateClientText(s.category, language),
            items: await Promise.all(
              s.items.map((item) => translateClientText(item, language)),
            ),
          })),
        ),
        Promise.all(
          ab.readingList.map(async (b) => ({
            ...b,
            note: await translateClientText(b.note, language),
          })),
        ),
      ]);

      updates.about = {
        subtitle: tSubtitle,
        philosophyTitle: tPhilTitle,
        philosophyContent: tPhilContent,
        backgroundTitle: tBgTitle,
        backgroundContent: tBgContent,
        convictionsTitle: tConvTitle,
        convictions: tConvictions,
        skills: tSkills,
        readingList: tReadingList,
      };

      if (!cancelled) {
        setDynamicSettings(updates);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [baseSettings, language]);

  const settings: BlogSettings = useMemo(
    () => ({
      ...baseSettings,
      ...dynamicSettings,
    }),
    [baseSettings, dynamicSettings],
  );

  const [rawPosts, setPosts] = useState<Post[]>(initialPosts);
  const [rawCategories, setCategories] =
    useState<Category[]>(initialCategories);
  const [rawTags, setTags] = useState<Tag[]>(initialTags);
  const [rawComments, setComments] = useState<Comment[]>(initialComments);
  const [media, setMedia] = useState<MediaItem[]>(initialMedia);
  const [rawActivities, setActivities] =
    useState<ActivityItem[]>(initialActivities);
  const [adminProfile, setAdminProfile] = useState<BackendAdminProfile | null>(
    null,
  );

  const isAuthenticated = Boolean(adminProfile);

  const categories: Category[] = useMemo(() => {
    if (language !== 'vi') return rawCategories;
    return rawCategories.map((cat) => {
      if (!cat.id.startsWith('cat-')) return cat;
      const vi = VI_CATEGORY_MAP[cat.slug];
      if (!vi) return cat;
      return {
        ...cat,
        name: vi.name,
        description: vi.description,
      };
    });
  }, [rawCategories, language]);

  const tags: Tag[] = useMemo(() => {
    if (language !== 'vi') return rawTags;
    return rawTags.map((tag) => {
      if (!tag.id.startsWith('tag-')) return tag;
      const viName =
        VI_TAG_MAP[tag.slug.toLowerCase()] ??
        VI_TAG_MAP[tag.name.toLowerCase()];
      if (!viName) return tag;
      return {
        ...tag,
        name: viName,
      };
    });
  }, [rawTags, language]);

  const posts: Post[] = useMemo(() => {
    return rawPosts.map((post) => {
      const isSeedFallback = post.id.startsWith('post-');
      const vi = language === 'vi' && isSeedFallback ? VI_POST_MAP[post.slug] : undefined;
      const localizedTags =
        language === 'vi' && isSeedFallback
          ? post.tags.map((t) => VI_TAG_MAP[t.toLowerCase()] ?? t)
          : post.tags;
      const content = vi ? vi.content : post.content;
      return {
        ...post,
        title: vi ? vi.title : post.title,
        subtitle: vi ? vi.subtitle : post.subtitle,
        content,
        coverCaption:
          language === 'vi'
            ? (VI_POST_MAP[post.slug]?.coverCaption ?? post.coverCaption)
            : post.coverCaption,
        tags: localizedTags,
        readingTime: estimateReadingTime(content, language),
        author: {
          ...post.author,
          role: settings.authorRole,
          bio: settings.authorBio,
        },
      };
    });
  }, [rawPosts, language, settings.authorRole, settings.authorBio]);

  const comments: Comment[] = useMemo(() => {
    return rawComments.map((c) => {
      // Map legacy seed postId ('post-1', 'post-2', 'post-3') to active DB post IDs if needed
      let normalizedPostId = c.postId;
      if (c.postId.startsWith('post-')) {
        const numericPart = c.postId.replace('post-', '');
        if (rawPosts.some((p) => p.id === numericPart)) {
          normalizedPostId = numericPart;
        }
      }
      if (language === 'vi' && VI_COMMENT_MAP[c.id]) {
        return {
          ...c,
          postId: normalizedPostId,
          content: VI_COMMENT_MAP[c.id],
        };
      }
      return {
        ...c,
        postId: normalizedPostId,
      };
    });
  }, [rawComments, rawPosts, language]);

  const activities: ActivityItem[] = useMemo(() => {
    if (language !== 'vi') return rawActivities;
    return rawActivities.map((act) => {
      if (VI_ACTIVITY_MAP[act.id]) {
        return {
          ...act,
          title: VI_ACTIVITY_MAP[act.id].title,
          description: VI_ACTIVITY_MAP[act.id].description,
        };
      }
      const titleMap: Record<string, string> = {
        'New article published': 'Đã xuất bản bài viết mới',
        'Draft created': 'Đã tạo bản nháp mới',
        'Article modified': 'Đã cập nhật bài viết',
        'Article deleted': 'Đã xóa bài viết',
        'Category added': 'Đã thêm chuyên mục mới',
        'Reader submitted comment': 'Độc giả đã gửi bình luận',
        'Settings updated': 'Đã cập nhật cài đặt hệ thống',
      };
      return {
        ...act,
        title: titleMap[act.title] ?? act.title,
      };
    });
  }, [rawActivities, language]);

  const mapBackendCategory = useCallback(
    (cat: BackendCategory): Category => ({
      id: String(cat.id),
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? '',
    }),
    [],
  );

  const mapBackendTag = useCallback(
    (tag: BackendTag): Tag => ({
      id: String(tag.id),
      name: tag.name,
      slug: tag.slug,
    }),
    [],
  );

  const mapBackendPost = useCallback(
    (
      bPost: BackendPost,
      currentSettings: BlogSettings,
      fallbackCategoryId: string,
    ): Post => {
      const firstCatId = bPost.categories?.[0]?.id
        ? String(bPost.categories[0].id)
        : fallbackCategoryId;
      const postTagNames = bPost.tags?.map((t) => t.name) ?? [];
      const status: PostStatus =
        bPost.status === 'PUBLISHED'
          ? 'published'
          : bPost.status === 'SCHEDULED'
            ? 'scheduled'
            : bPost.status === 'ARCHIVED'
              ? 'archived'
              : 'draft';
      const subtitle = bPost.excerpt ?? '';

      return {
        id: String(bPost.id),
        slug: bPost.slug,
        title: bPost.title,
        subtitle,
        content: bPost.content,
        coverImage:
          bPost.coverImage ||
          'https://images.unsplash.com/photo-1507842229451-7f01be7fe80d?auto=format&fit=crop&w=1200&q=80',
        categoryId: firstCatId,
        tags: postTagNames,
        author: {
          name: currentSettings.authorName,
          role: currentSettings.authorRole,
          avatar: currentSettings.authorAvatar,
          bio: currentSettings.authorBio,
        },
        status,
        publishedAt: bPost.publishedAt ?? bPost.createdAt,
        scheduledAt: bPost.scheduledAt ?? undefined,
        updatedAt: bPost.updatedAt,
        readingTime: estimateReadingTime(bPost.content, language),
        views: 1240 + (bPost.id * 317) % 2500,
        featured: Boolean(bPost.isFeatured),
        seriesName: bPost.seriesName ?? undefined,
        seriesOrder:
          bPost.seriesOrder !== null && bPost.seriesOrder !== undefined
            ? Number(bPost.seriesOrder)
            : undefined,
        seo: {
          metaTitle: bPost.title,
          metaDescription: subtitle,
        },
      };
    },
    [language],
  );

  const refreshDataFromApi = useCallback(async () => {
    try {
      apiClient.setLanguage(language);
      let currentAdmin: BackendAdminProfile | null = null;
      if (
        !apiClient.getAccessToken() &&
        typeof document !== 'undefined' &&
        document.cookie.includes('vibe_csrf_token=')
      ) {
        await apiClient.tryRefreshToken();
      }
      if (apiClient.getAccessToken()) {
        try {
          currentAdmin = await apiClient.getMe();
          setAdminProfile(currentAdmin);
        } catch {
          setAdminProfile(null);
        }
      }

      const [
        backendCategories,
        backendTags,
        backendPosts,
        backendSettings,
        backendMedia,
      ] = await Promise.all([
        apiClient.getCategories(),
        apiClient.getTags(),
        currentAdmin ? apiClient.getAdminPosts() : apiClient.getPublicPosts(),
        apiClient.getSettings().catch(() => null),
        apiClient.getMediaAssets().catch(() => null),
      ]);

      const activeSettings = normalizeSettings(backendSettings);
      if (backendSettings) {
        setSettings(activeSettings);
      }

      if (backendMedia && backendMedia.length > 0) {
        setMedia(
          backendMedia.map((m) => ({
            id: m.publicId || m.id,
            name: m.name,
            url: m.url,
            size: m.size,
            dimensions: m.dimensions,
            mimeType: m.mimeType,
            createdAt: m.createdAt,
          })),
        );
      }

      const mappedCategories = backendCategories.map(mapBackendCategory);
      const mappedTags = backendTags.map(mapBackendTag);
      const defaultCatId = mappedCategories[0]?.id ?? '';

      const mappedPosts = backendPosts.map((p) =>
        mapBackendPost(p, activeSettings, defaultCatId),
      );
      if (mappedPosts.length > 0 && !mappedPosts.some((p) => p.featured)) {
        mappedPosts[0].featured = true;
      }

      setCategories(mappedCategories);
      setTags(mappedTags);
      setPosts(mappedPosts);
    } catch {
      // Fallback to local storage / seed data when running Frontend standalone
    }
  }, [language, mapBackendCategory, mapBackendTag, mapBackendPost]);

  const fetchPostBySlug = useCallback(
    async (slug: string): Promise<Post | null> => {
      try {
        apiClient.setLanguage(language);
        const bPost = await apiClient.getPublicPostBySlug(slug);
        let mappedResult: Post | null = null;
        setPosts((prev) => {
          const existing = prev.find(
            (p) => p.slug === slug || p.id === String(bPost.id),
          );
          const mapped = mapBackendPost(
            bPost,
            settings,
            existing?.categoryId ?? '1',
          );
          mapped.views = existing?.views ?? 1240;
          mapped.featured = bPost.isFeatured ?? existing?.featured ?? false;
          mappedResult = mapped;
          const exists = prev.some((p) => p.id === mapped.id);
          return exists
            ? prev.map((p) => (p.id === mapped.id ? mapped : p))
            : [mapped, ...prev];
        });
        return mappedResult;
      } catch {
        return null;
      }
    },
    [language, mapBackendPost, settings],
  );

  const fetchPostById = useCallback(
    async (id: string): Promise<Post | null> => {
      if (Number.isNaN(Number(id))) {
        return null;
      }
      try {
        apiClient.setLanguage(language);
        const bPost = await apiClient.getAdminPostById(id);
        let mappedResult: Post | null = null;
        setPosts((prev) => {
          const existing = prev.find((p) => p.id === String(bPost.id));
          const mapped = mapBackendPost(
            bPost,
            settings,
            existing?.categoryId ?? '1',
          );
          mapped.views = existing?.views ?? 1240;
          mapped.featured = bPost.isFeatured ?? existing?.featured ?? false;
          mappedResult = mapped;
          const exists = prev.some((p) => p.id === mapped.id);
          return exists
            ? prev.map((p) => (p.id === mapped.id ? mapped : p))
            : [mapped, ...prev];
        });
        return mappedResult;
      } catch {
        return null;
      }
    },
    [language, mapBackendPost, settings],
  );

  const fetchCategoryById = useCallback(
    async (id: string): Promise<Category | null> => {
      if (Number.isNaN(Number(id))) {
        return null;
      }
      try {
        apiClient.setLanguage(language);
        const bCat = await apiClient.getCategoryById(id);
        const mapped = mapBackendCategory(bCat);
        setCategories((prev) =>
          prev.map((c) => (c.id === mapped.id ? mapped : c)),
        );
        return mapped;
      } catch {
        return null;
      }
    },
    [language, mapBackendCategory],
  );

  const queryPublicPosts = useCallback(
    async (params: BackendPostQueryParams): Promise<Post[]> => {
      apiClient.setLanguage(language);
      const bPosts = await apiClient.getPublicPosts(params);
      return bPosts.map((p) =>
        mapBackendPost(p, settings, categories[0]?.id ?? ''),
      );
    },
    [language, mapBackendPost, settings, categories],
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.settings) setSettings(normalizeSettings(parsed.settings));
        if (parsed.comments) setComments(parsed.comments);
        if (parsed.media) setMedia(parsed.media);
        if (parsed.activities) setActivities(parsed.activities);
      }
    } catch (e) {
      console.error('Failed to restore from local storage:', e);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isLoaded) {
      void refreshDataFromApi();
    }
  }, [isLoaded, refreshDataFromApi]);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      const data = {
        settings: rawSettings,
        comments: rawComments,
        media,
        activities: rawActivities,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to sync to local storage:', e);
    }
  }, [rawSettings, rawComments, media, rawActivities, isLoaded]);

  const logActivity = useCallback(
    (
      type: ActivityItem['type'],
      title: string,
      description: string,
      link?: string,
    ) => {
      const item: ActivityItem = {
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        type,
        title,
        description,
        timestamp: new Date().toISOString(),
        link,
      };
      setActivities((prev) => [item, ...prev.slice(0, 20)]);
    },
    [],
  );

  const loginAdmin = useCallback(
    async (email: string, password: string) => {
      const result = await apiClient.login(email, password);
      setAdminProfile(result.admin);
      await refreshDataFromApi();
    },
    [refreshDataFromApi],
  );

  const logoutAdmin = useCallback(async () => {
    await apiClient.logout();
    setAdminProfile(null);
    await refreshDataFromApi();
  }, [refreshDataFromApi]);

  const updateAdminCredentials = useCallback(
    async (data: {
      currentPassword: string;
      email?: string;
      newPassword?: string;
    }): Promise<BackendAdminProfile> => {
      const updated = await apiClient.updateAdminCredentials(data);
      setAdminProfile(updated);
      return updated;
    },
    [],
  );

  const resolveTagIdsForNames = useCallback(
    async (tagNames: string[]): Promise<number[]> => {
      const ids: number[] = [];
      for (const rawName of tagNames) {
        const trimmed = rawName.trim();
        if (!trimmed) continue;
        const existing = rawTags.find(
          (t) =>
            t.name.toLowerCase() === trimmed.toLowerCase() ||
            (VI_TAG_MAP[t.slug.toLowerCase()] ?? '').toLowerCase() ===
              trimmed.toLowerCase(),
        );
        if (existing && !Number.isNaN(Number(existing.id))) {
          ids.push(Number(existing.id));
        } else {
          try {
            const created = await apiClient.createTag({ name: trimmed });
            setTags((prev) => [...prev, mapBackendTag(created)]);
            ids.push(created.id);
          } catch {
            // ignore if tag creation fails
          }
        }
      }
      return ids;
    },
    [rawTags, mapBackendTag],
  );

  const createPost = useCallback(
    (
      postData: Omit<Post, 'id' | 'views' | 'publishedAt' | 'updatedAt'>,
    ): Post => {
      const now = new Date().toISOString();
      const tempId = `post-${Date.now()}`;
      const newPost: Post = {
        ...postData,
        id: tempId,
        views: 0,
        publishedAt: postData.status === 'published' ? now : '',
        updatedAt: now,
      };

      setPosts((prev) => [newPost, ...prev]);
      logActivity(
        postData.status === 'published' ? 'post_published' : 'post_created',
        postData.status === 'published'
          ? 'New article published'
          : 'Draft created',
        `"${newPost.title}"`,
        `/admin/posts/${newPost.id}/edit`,
      );

      void (async () => {
        try {
          const tagIds = await resolveTagIdsForNames(postData.tags);
          const categoryIds =
            postData.categoryId && !Number.isNaN(Number(postData.categoryId))
              ? [Number(postData.categoryId)]
              : [];

          const createdBackend = await apiClient.createPost({
            title: postData.title,
            slug: postData.slug,
            excerpt: postData.subtitle || null,
            content: postData.content,
            coverImage: postData.coverImage || null,
            status:
              postData.status === 'published'
                ? 'PUBLISHED'
                : postData.status === 'scheduled'
                  ? 'SCHEDULED'
                  : postData.status === 'archived'
                    ? 'ARCHIVED'
                    : 'DRAFT',
            scheduledAt: postData.scheduledAt ?? null,
            isFeatured: postData.featured,
            seriesName: postData.seriesName || null,
            seriesOrder: postData.seriesOrder ?? null,
            categoryIds,
            tagIds,
          });

          const mapped = mapBackendPost(
            createdBackend,
            settings,
            postData.categoryId,
          );
          mapped.featured = postData.featured;
          setPosts((prev) =>
            prev.map((p) => (p.id === tempId ? mapped : p)),
          );
        } catch (err) {
          console.error('Failed to persist post to Backend API:', err);
        }
      })();

      return newPost;
    },
    [logActivity, resolveTagIdsForNames, mapBackendPost, settings],
  );

  const updatePost = useCallback(
    (id: string, changes: Partial<Post>) => {
      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== id) return post;
          const isPublishingNow =
            post.status !== 'published' && changes.status === 'published';
          const updated: Post = {
            ...post,
            ...changes,
            updatedAt: new Date().toISOString(),
            publishedAt: isPublishingNow
              ? new Date().toISOString()
              : post.publishedAt,
          };
          return updated;
        }),
      );
      logActivity(
        'post_updated',
        'Article modified',
        `ID: ${id}`,
        `/admin/posts/${id}/edit`,
      );

      if (!Number.isNaN(Number(id))) {
        void (async () => {
          try {
            const tagIds = changes.tags
              ? await resolveTagIdsForNames(changes.tags)
              : undefined;
            const categoryIds =
              changes.categoryId && !Number.isNaN(Number(changes.categoryId))
                ? [Number(changes.categoryId)]
                : undefined;

            await apiClient.updatePost(id, {
              title: changes.title,
              slug: changes.slug,
              excerpt: changes.subtitle,
              content: changes.content,
              coverImage: changes.coverImage,
              status: changes.status
                ? changes.status === 'published'
                  ? 'PUBLISHED'
                  : changes.status === 'scheduled'
                    ? 'SCHEDULED'
                    : changes.status === 'archived'
                      ? 'ARCHIVED'
                      : 'DRAFT'
                : undefined,
              scheduledAt:
                changes.scheduledAt !== undefined
                  ? changes.scheduledAt || null
                  : undefined,
              isFeatured: changes.featured,
              seriesName:
                changes.seriesName !== undefined
                  ? changes.seriesName || null
                  : undefined,
              seriesOrder:
                changes.seriesOrder !== undefined
                  ? changes.seriesOrder ?? null
                  : undefined,
              categoryIds,
              tagIds,
            });
          } catch (err) {
            console.error('Failed to update post on Backend API:', err);
          }
        })();
      }
    },
    [logActivity, resolveTagIdsForNames],
  );

  const deletePost = useCallback(
    (id: string) => {
      const target = posts.find((p) => p.id === id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      setComments((prev) => prev.filter((c) => c.postId !== id));
      if (target) {
        logActivity(
          'post_updated',
          'Article deleted',
          `"${target.title}"`,
        );
      }
      if (!Number.isNaN(Number(id))) {
        void apiClient.deletePost(id).catch((err) => {
          console.error('Failed to delete post on Backend API:', err);
        });
      }
    },
    [posts, logActivity],
  );

  const togglePublishPost = useCallback(
    (id: string) => {
      const target = posts.find((p) => p.id === id);
      if (!target) return;
      const nextStatus: PostStatus =
        target.status === 'published' ? 'draft' : 'published';
      const now = new Date().toISOString();

      setPosts((prev) =>
        prev.map((post) => {
          if (post.id !== id) return post;
          return {
            ...post,
            status: nextStatus,
            publishedAt:
              nextStatus === 'published' && !post.publishedAt
                ? now
                : post.publishedAt,
            updatedAt: now,
          };
        }),
      );

      if (!Number.isNaN(Number(id))) {
        void (
          nextStatus === 'published'
            ? apiClient.publishPost(id)
            : apiClient.unpublishPost(id)
        ).catch((err) => {
          console.error('Failed to toggle publish status on Backend API:', err);
        });
      }
    },
    [posts],
  );

  const bulkUpdatePosts = useCallback(
    (ids: string[], action: 'publish' | 'draft' | 'delete') => {
      if (action === 'delete') {
        setPosts((prev) => prev.filter((p) => !ids.includes(p.id)));
        setComments((prev) => prev.filter((c) => !ids.includes(c.postId)));
        for (const id of ids) {
          if (!Number.isNaN(Number(id))) {
            void apiClient.deletePost(id).catch(() => undefined);
          }
        }
      } else {
        const nextStatus: PostStatus =
          action === 'publish' ? 'published' : 'draft';
        const now = new Date().toISOString();
        setPosts((prev) =>
          prev.map((post) => {
            if (!ids.includes(post.id)) return post;
            return {
              ...post,
              status: nextStatus,
              publishedAt:
                nextStatus === 'published' && !post.publishedAt
                  ? now
                  : post.publishedAt,
              updatedAt: now,
            };
          }),
        );
        for (const id of ids) {
          if (!Number.isNaN(Number(id))) {
            void (
              action === 'publish'
                ? apiClient.publishPost(id)
                : apiClient.unpublishPost(id)
            ).catch(() => undefined);
          }
        }
      }
    },
    [],
  );

  const incrementViews = useCallback((id: string) => {
    const viewedKey = `viewed_${id}`;
    if (sessionStorage.getItem(viewedKey)) return;
    sessionStorage.setItem(viewedKey, 'true');

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== id) return post;
        return { ...post, views: (post.views || 0) + 1 };
      }),
    );
  }, []);

  const createCategory = useCallback(
    (categoryData: Omit<Category, 'id'>): Category => {
      const tempId = `cat-${Date.now()}`;
      const newCategory: Category = {
        ...categoryData,
        id: tempId,
      };
      setCategories((prev) => [...prev, newCategory]);
      logActivity(
        'category_created',
        'Category added',
        `"${newCategory.name}"`,
      );

      void apiClient
        .createCategory({
          name: categoryData.name,
          slug: categoryData.slug,
          description: categoryData.description,
        })
        .then((created) => {
          setCategories((prev) =>
            prev.map((c) => (c.id === tempId ? mapBackendCategory(created) : c)),
          );
        })
        .catch((err) => {
          console.error('Failed to create category on Backend API:', err);
        });

      return newCategory;
    },
    [logActivity, mapBackendCategory],
  );

  const updateCategory = useCallback(
    (id: string, changes: Partial<Category>) => {
      setCategories((prev) =>
        prev.map((cat) => (cat.id === id ? { ...cat, ...changes } : cat)),
      );
      if (!Number.isNaN(Number(id))) {
        void apiClient
          .updateCategory(id, {
            name: changes.name,
            slug: changes.slug,
            description: changes.description,
          })
          .catch((err) => {
            console.error('Failed to update category on Backend API:', err);
          });
      }
    },
    [],
  );

  const deleteCategory = useCallback(
    (id: string): boolean => {
      const hasPosts = posts.some((p) => p.categoryId === id);
      if (hasPosts) {
        return false;
      }
      setCategories((prev) => prev.filter((c) => c.id !== id));
      if (!Number.isNaN(Number(id))) {
        void apiClient.deleteCategory(id).catch((err) => {
          console.error('Failed to delete category on Backend API:', err);
        });
      }
      return true;
    },
    [posts],
  );

  const createTag = useCallback(
    (name: string): Tag => {
      const slug = name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-');
      const tempId = `tag-${Date.now()}`;
      const newTag: Tag = {
        id: tempId,
        name: name.trim(),
        slug,
      };
      setTags((prev) => [...prev, newTag]);

      void apiClient
        .createTag({ name: name.trim(), slug })
        .then((created) => {
          setTags((prev) =>
            prev.map((t) => (t.id === tempId ? mapBackendTag(created) : t)),
          );
        })
        .catch((err) => {
          console.error('Failed to create tag on Backend API:', err);
        });

      return newTag;
    },
    [mapBackendTag],
  );

  const updateTag = useCallback((id: string, name: string) => {
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-');
    setTags((prev) =>
      prev.map((t) => (t.id === id ? { ...t, name, slug } : t)),
    );
    if (!Number.isNaN(Number(id))) {
      void apiClient.updateTag(id, { name, slug }).catch((err) => {
        console.error('Failed to update tag on Backend API:', err);
      });
    }
  }, []);

  const deleteTag = useCallback((id: string) => {
    setTags((prev) => prev.filter((t) => t.id !== id));
    if (!Number.isNaN(Number(id))) {
      void apiClient.deleteTag(id).catch((err) => {
        console.error('Failed to delete tag on Backend API:', err);
      });
    }
  }, []);

  const addComment = useCallback(
    (commentData: {
      postId: string;
      authorName: string;
      authorEmail: string;
      content: string;
    }): Comment => {
      const newComment: Comment = {
        id: `com-${Date.now()}`,
        postId: commentData.postId,
        authorName: commentData.authorName,
        authorEmail: commentData.authorEmail,
        content: commentData.content,
        createdAt: new Date().toISOString(),
        status: 'pending',
      };
      setComments((prev) => [newComment, ...prev]);
      logActivity(
        'comment_added',
        'Reader submitted comment',
        `${commentData.authorName}`,
      );
      return newComment;
    },
    [logActivity],
  );

  const updateCommentStatus = useCallback(
    (id: string, status: CommentStatus) => {
      setComments((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c)),
      );
    },
    [],
  );

  const deleteComment = useCallback((id: string) => {
    setComments((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const addMedia = useCallback(
    (mediaData: Omit<MediaItem, 'id' | 'createdAt'>): MediaItem => {
      const tempId = `med-${Date.now()}`;
      const newItem: MediaItem = {
        ...mediaData,
        id: tempId,
        createdAt: new Date().toISOString(),
      };
      setMedia((prev) => [newItem, ...prev]);

      void apiClient
        .createMediaAsset({
          name: mediaData.name,
          url: mediaData.url,
          publicId: tempId,
          size: mediaData.size,
          dimensions: mediaData.dimensions,
          mimeType: mediaData.mimeType,
        })
        .then((saved) => {
          setMedia((prev) =>
            prev.map((m) =>
              m.id === tempId
                ? {
                    ...m,
                    id: saved.publicId || saved.id,
                    createdAt: saved.createdAt,
                  }
                : m,
            ),
          );
        })
        .catch(() => undefined);

      return newItem;
    },
    [],
  );

  const uploadMediaFile = useCallback(
    async (file: File, customName?: string): Promise<MediaItem> => {
      const uploaded = await apiClient.uploadImage(file, customName);
      const sizeKb = (uploaded.bytes / 1024).toFixed(1);
      const newItem: MediaItem = {
        id: uploaded.publicId,
        name: uploaded.name || customName?.trim() || file.name,
        url: uploaded.url,
        size: uploaded.size || `${sizeKb} KB`,
        dimensions: uploaded.dimensions || `${uploaded.width} × ${uploaded.height}`,
        mimeType: uploaded.mimeType || file.type || `image/${uploaded.format}`,
        createdAt: uploaded.createdAt || new Date().toISOString(),
      };
      setMedia((prev) => [
        newItem,
        ...prev.filter((m) => m.id !== newItem.id),
      ]);
      return newItem;
    },
    [],
  );

  const deleteMedia = useCallback((id: string) => {
    setMedia((prev) => prev.filter((m) => m.id !== id));
    void apiClient.deleteUploadedImage(id).catch(() => undefined);
  }, []);

  const updateSettings = useCallback(
    async (newSettings: Partial<BlogSettings>): Promise<void> => {
      let mergedSettings: BlogSettings = initialSettings;
      setSettings((prev) => {
        mergedSettings = normalizeSettings({
          ...prev,
          ...newSettings,
          socialLinks: {
            ...prev.socialLinks,
            ...(newSettings.socialLinks ?? {}),
          },
          seo: {
            ...prev.seo,
            ...(newSettings.seo ?? {}),
          },
          about: {
            ...prev.about,
            ...(newSettings.about ?? {}),
          },
        });
        return mergedSettings;
      });
      setDynamicSettings({});
      logActivity(
        'settings_updated',
        'Settings updated',
        'Editorial parameters modified',
      );

      try {
        const saved = await apiClient.updateSettings(mergedSettings);
        setSettings(normalizeSettings(saved));
      } catch (err) {
        console.error('Failed to persist settings to Backend API:', err);
      }
    },
    [logActivity],
  );

  const resetToSampleData = useCallback(() => {
    setSettings(initialSettings);
    setPosts(initialPosts);
    setCategories(initialCategories);
    setTags(initialTags);
    setComments(initialComments);
    setMedia(initialMedia);
    setActivities(initialActivities);
    localStorage.removeItem(STORAGE_KEY);
    void (async () => {
      if (apiClient.getAccessToken()) {
        await apiClient.resetSettings().catch(() => undefined);
      }
      await refreshDataFromApi();
    })();
  }, [refreshDataFromApi]);

  return (
    <BlogContext.Provider
      value={{
        settings,
        posts,
        categories,
        tags,
        comments,
        media,
        activities,
        isAuthenticated,
        adminProfile,
        loginAdmin,
        logoutAdmin,
        updateAdminCredentials,
        refreshDataFromApi,
        fetchPostBySlug,
        fetchPostById,
        fetchCategoryById,
        queryPublicPosts,
        createPost,
        updatePost,
        deletePost,
        togglePublishPost,
        bulkUpdatePosts,
        incrementViews,
        createCategory,
        updateCategory,
        deleteCategory,
        createTag,
        updateTag,
        deleteTag,
        addComment,
        updateCommentStatus,
        deleteComment,
        addMedia,
        uploadMediaFile,
        deleteMedia,
        updateSettings,
        resetToSampleData,
      }}
    >
      {children}
    </BlogContext.Provider>
  );
};

export const useBlog = () => {
  const context = useContext(BlogContext);
  if (!context) {
    throw new Error('useBlog must be used within a BlogProvider');
  }
  return context;
};
