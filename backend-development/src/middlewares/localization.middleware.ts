import dns from 'node:dns';
import { NextFunction, Request, Response } from 'express';

// Force IPv4 resolution first inside Docker Alpine container to avoid 4s IPv6 DNS timeout
dns.setDefaultResultOrder('ipv4first');

const API_MESSAGE_VI: Record<string, string> = {
  'System is healthy': 'Hệ thống đang hoạt động tốt',
  'System is degraded': 'Hệ thống đang gặp sự cố',
  'Logged in successfully': 'Đăng nhập thành công',
  'Token refreshed successfully': 'Làm mới phiên đăng nhập thành công',
  'Logged out successfully': 'Đăng xuất thành công',
  'Admin profile retrieved successfully':
    'Lấy thông tin Quản trị viên thành công',
  'Published posts retrieved successfully':
    'Lấy danh sách bài viết đã xuất bản thành công',
  'All posts retrieved successfully':
    'Lấy toàn bộ danh sách bài viết thành công',
  'Post retrieved successfully': 'Lấy chi tiết bài viết thành công',
  'Post created successfully': 'Tạo bài viết mới thành công',
  'Post updated successfully': 'Cập nhật bài viết thành công',
  'Post published successfully': 'Xuất bản bài viết thành công',
  'Post unpublished successfully': 'Chuyển bài viết về bản nháp thành công',
  'Post deleted successfully': 'Xóa bài viết thành công',
  'Categories retrieved successfully': 'Lấy danh sách chuyên mục thành công',
  'Category retrieved successfully': 'Lấy thông tin chuyên mục thành công',
  'Category created successfully': 'Tạo chuyên mục mới thành công',
  'Category updated successfully': 'Cập nhật chuyên mục thành công',
  'Category deleted successfully': 'Xóa chuyên mục thành công',
  'Tags retrieved successfully': 'Lấy danh sách thẻ thành công',
  'Tag created successfully': 'Tạo thẻ mới thành công',
  'Tag updated successfully': 'Cập nhật thẻ thành công',
  'Tag deleted successfully': 'Xóa thẻ thành công',
  'Site settings retrieved successfully': 'Lấy thông tin cài đặt thành công',
  'Site settings updated successfully':
    'Cập nhật thông tin cài đặt và giới thiệu thành công',
  'Site settings reset successfully': 'Khôi phục cài đặt mặc định thành công',
  'Media assets retrieved successfully':
    'Lấy danh sách thư viện Media thành công',
  'Media asset saved successfully':
    'Lưu tài nguyên Media vào thư viện thành công',
  'Post revisions retrieved successfully':
    'Lấy lịch sử phiên bản bài viết thành công',
  'Post revision saved successfully': 'Lưu phiên bản nháp thành công',
  'Admin credentials updated successfully':
    'Cập nhật thông tin tài khoản Admin thành công',
  'Current password is incorrect': 'Mật khẩu hiện tại không chính xác',
  'Image uploaded to Cloudinary successfully':
    'Tải ảnh lên Cloudinary thành công',
  'Image deleted from Cloudinary successfully':
    'Xóa ảnh khỏi Cloudinary thành công',
  'Invalid email or password': 'Email hoặc mật khẩu không chính xác',
  'Authentication required. Please provide a valid Bearer token.':
    'Yêu cầu xác thực. Vui lòng đăng nhập để tiếp tục.',
  'Invalid or expired access token':
    'Phiên đăng nhập không hợp lệ hoặc đã hết hạn',
};

const CATEGORY_VI: Record<
  string,
  { enName: string; name: string; description: string }
> = {
  'systems-architecture': {
    enName: 'Systems & Architecture',
    name: 'Hệ Thống & Kiến Trúc',
    description:
      'Các bất biến phân tán, cơ chế lưu trữ dữ liệu và kỹ nghệ xây dựng phần mềm bền vững.',
  },
  'design-typography': {
    enName: 'Design & Typography',
    name: 'Thiết Kế & Nghệ Thuật Chữ',
    description:
      'Hệ thống lưới Thụy Sĩ (Swiss Grid), nhịp điệu thị giác và giao diện biên tập tối giản.',
  },
  'design-and-systems': {
    enName: 'Design & Systems',
    name: 'Thiết Kế & Hệ Thống',
    description:
      'Giao điểm giữa hệ thống lưới Thụy Sĩ, công thái học kỹ thuật số và giao diện người dùng bền vững.',
  },
  'essays-philosophy': {
    enName: 'Essays & Philosophy',
    name: 'Tiểu Luận & Triết Lý',
    description:
      'Những suy ngẫm dài hạn về công nghệ, tính chủ thể và các công cụ tĩnh lặng.',
  },
  'essays-and-philosophy': {
    enName: 'Essays & Philosophy',
    name: 'Tiểu Luận & Triết Lý',
    description:
      'Suy ngẫm về sự tập trung, không gian làm việc tri thức hiện đại, thói quen đọc và sự tiết chế.',
  },
  'software-craft': {
    enName: 'Software Craft',
    name: 'Kỹ Nghệ Phần Mềm',
    description:
      'Lập trình kỷ luật, kiến trúc mô-đun và triết lý xây dựng phần mềm trường tồn với thời gian.',
  },
  architecture: {
    enName: 'Architecture',
    name: 'Kiến Trúc Phần Mềm',
    description:
      'Phân tích chuyên sâu về máy trạng thái (State Machines), luồng sự kiện và hệ thống Backend độ tin cậy cao.',
  },
};

const TAG_VI: Record<string, { enName: string; name: string }> = {
  architecture: { enName: 'Architecture', name: 'Kiến Trúc' },
  typography: { enName: 'Typography', name: 'Nghệ Thuật Chữ' },
  typescript: { enName: 'TypeScript', name: 'TypeScript' },
  mysql: { enName: 'MySQL', name: 'MySQL' },
  'swiss-design': { enName: 'Swiss Design', name: 'Thiết Kế Thụy Sĩ' },
  simplicity: { enName: 'Simplicity', name: 'Sự Tối Giản' },
  frontend: { enName: 'Frontend', name: 'Giao Diện (Frontend)' },
  'reading-notes': { enName: 'Reading Notes', name: 'Ghi Chép Đọc Sách' },
  'software-craft': { enName: 'Software Craft', name: 'Kỹ Nghệ Phần Mềm' },
};

const POST_VI: Record<
  string,
  { enTitle: string; title: string; excerpt: string; content: string }
> = {
  'the-geometry-of-restraint': {
    enTitle:
      'The Geometry of Restraint: Why Swiss Grids Outlast Interface Trends',
    title:
      'Hình Học Của Sự Tiết Chế: Vì Sao Lưới Thụy Sĩ Vượt Thời Gian Trước Mọi Xu Hướng Giao Diện',
    excerpt:
      'Cách các tỷ lệ toán học, đường kẻ mảnh (hairlines) và phân cấp chữ tạo nên những ấn phẩm kỹ thuật số không bao giờ lỗi thời.',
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
  'designing-layered-backend-systems': {
    enTitle:
      'Designing Layered Backend Systems with Clean Architecture and TypeScript',
    title:
      'Thiết Kế Hệ Thống Backend Phân Tầng Với Clean Architecture Và TypeScript',
    excerpt:
      'Tách biệt thực thể nghiệp vụ (Entities), tầng truy xuất dữ liệu (Repositories) và bộ nhớ đệm (Redis Cache) để hệ thống luôn dễ kiểm thử và mở rộng.',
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
    enTitle: 'Finite State Machines: Architecture That Defies Entropic Decay',
    title:
      'Máy Trạng Thái Hữu Hạn (Finite State Machines): Kiến Trúc Chống Lại Sự Hỗn Loạn',
    excerpt:
      'Việc lạm dụng các biến cờ Boolean rời rạc trong quản lý trạng thái giao diện chính là nguồn cơn của những lỗi khó tìm nhất.',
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
    enTitle: 'The Lost Art of the Digital Garden: Against the Stream',
    title:
      'Nghệ Thuật Đã Mất Của Khu Vườn Kỹ Thuật Số: Đi Ngược Lại Dòng Chảy Thuật Toán',
    excerpt:
      'Vì sao các bảng tin sắp xếp theo thời gian thực luôn cổ súy cho những phản ứng bề nổi, và cách "khu vườn số" nuôi dưỡng tư duy chiều sâu.',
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
    enTitle:
      'Notes on The Monochrome Palette: Optical Harmony Without Hue Overload',
    title:
      'Ghi Chép Về Bảng Màu Đơn Sắc: Sự Hài Hòa Thị Giác Không Cần Đa Sắc Độ',
    excerpt:
      'Cách làm việc với các sắc độ đen mực in, trắng giấy báo và xám ấm giúp mài sắc khả năng cảm nhận phân cấp không gian của bạn.',
    content: `## Thang Độ Sáng (Value Scale) Là Nền Tảng

Khi một nhà thiết kế mở công cụ vẽ và lập tức chọn bốn màu sắc rực rỡ, họ thường đang dùng màu sắc để bù đắp cho sự yếu kém trong phân cấp độ tương phản. Nếu một giao diện không thể hiểu được ở chế độ thang độ xám (grayscale), không một màu tím neon nào có thể cứu vãn sự rối rắm bên dưới.

### Bốn Sắc Độ Cốt Lõi Của Mực In Biên Tập

* **Mực Chính (Base Ink)**: \`#111215\` (sắc đen carbon đậm với độ ấm vi mô)
* **Mực Phụ (Secondary Ink)**: \`#585960\` (màu chì trầm cho thông tin phụ, thời gian và chú thích ảnh)
* **Đường Kẻ Mảnh (Hairline Rule)**: \`#E4E4DC\` (đường kẻ màu xám xương tạo cấu trúc mà không gây xao nhãng)
* **Giấy Nền (Canvas Paper)**: \`#FBFBF9\` (tông màu giấy in báo giúp giảm mỏi mắt khi đọc các bài viết dài hàng giờ liền)

Khi bạn giới hạn bảng màu trong bốn sắc độ này, phân cấp thị giác sẽ trở thành bài toán thuần túy của tỷ lệ, độ đậm nhạt và khoảng trống âm (negative space).`,
  },
  'crafting-offline-first-local-first-data-layers': {
    enTitle: 'Draft: The Architecture of Local-First Web Applications',
    title:
      'Bản Nháp: Kiến Trúc Ứng Dụng Web Ưu Tiên Dữ Liệu Cục Bộ (Local-First)',
    excerpt:
      'Khám phá cấu trúc dữ liệu tự hợp nhất không xung đột (CRDTs), cập nhật giao diện tức thì (Optimistic UI) và độ bền dữ liệu ngoại tuyến.',
    content: `## Nguyên Lý Phần Mềm Local-First

Bài viết nháp khám phá cấu trúc dữ liệu CRDTs, SQLite biên dịch sang WebAssembly qua OPFS, và cách giúp ứng dụng web phản hồi tức thì bằng cách coi thiết bị của người dùng là cơ sở dữ liệu chính thay vì chỉ là bộ nhớ đệm tạm thời.`,
  },
};

// In-memory LRU-like cache for dynamic auto-translations (EN <-> VI)
const dynamicTranslationCache = new Map<string, string>();

const VIETNAMESE_CHAR_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

function hasVietnameseCharacters(text: string): boolean {
  return VIETNAMESE_CHAR_REGEX.test(text);
}

/**
 * Translates any arbitrary text to targetLang ('vi' | 'en') while preserving Markdown code blocks.
 */
async function autoTranslateText(
  text: string | null | undefined,
  targetLang: 'vi' | 'en',
): Promise<string> {
  if (!text || !text.trim()) {
    return text ?? '';
  }

  // Skip translation if text is already in target language
  const isViSource = hasVietnameseCharacters(text);
  if (targetLang === 'vi' && isViSource) {
    return text;
  }
  if (targetLang === 'en' && !isViSource) {
    return text;
  }

  const cacheKey = `${targetLang}::${text}`;
  const cached = dynamicTranslationCache.get(cacheKey);
  if (cached !== undefined) {
    return cached;
  }

  // Extract fenced code blocks (```...```) and inline code (`...`) so code is never altered
  const codeBlocks: string[] = [];
  const textWithoutCode = text
    .replace(/```[\s\S]*?```/g, (match) => {
      const idx = codeBlocks.length;
      codeBlocks.push(match);
      return `__CODE_BLOCK_${idx}__`;
    })
    .replace(/`[^`\n]+`/g, (match) => {
      const idx = codeBlocks.length;
      codeBlocks.push(match);
      return `__CODE_BLOCK_${idx}__`;
    });

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(
      textWithoutCode,
    )}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      return text;
    }

    const json = (await response.json()) as unknown[];
    const sentences = Array.isArray(json?.[0]) ? (json[0] as unknown[]) : [];
    let translated = sentences
      .map((s) => (Array.isArray(s) && typeof s[0] === 'string' ? s[0] : ''))
      .join('');

    if (!translated.trim()) {
      return text;
    }

    // Restore fenced code blocks
    translated = translated.replace(
      /__CODE_BLOCK_(\d+)__/g,
      (_, idxStr: string) => codeBlocks[Number(idxStr)] ?? '',
    );

    if (dynamicTranslationCache.size > 2000) {
      dynamicTranslationCache.clear();
    }
    dynamicTranslationCache.set(cacheKey, translated);
    return translated;
  } catch {
    return text;
  }
}

async function translateDataRecursive(
  item: unknown,
  targetLang: 'vi' | 'en',
): Promise<unknown> {
  if (!item || typeof item !== 'object') {
    return item;
  }

  if (Array.isArray(item)) {
    return Promise.all(
      item.map((sub) => translateDataRecursive(sub, targetLang)),
    );
  }

  const record = { ...(item as Record<string, unknown>) };

  // 1. Category object (has slug, name, description, no content)
  if (
    typeof record.slug === 'string' &&
    typeof record.name === 'string' &&
    !('content' in record) &&
    'description' in record
  ) {
    const knownCat = CATEGORY_VI[record.slug];
    if (targetLang === 'vi' && knownCat && record.name === knownCat.enName) {
      record.name = knownCat.name;
      record.description = knownCat.description;
    } else {
      const [tName, tDesc] = await Promise.all([
        autoTranslateText(record.name, targetLang),
        typeof record.description === 'string'
          ? autoTranslateText(record.description, targetLang)
          : Promise.resolve(record.description),
      ]);
      record.name = tName;
      record.description = tDesc;
    }
  }

  // 2. Tag object (has slug, name, no description, no content)
  if (
    typeof record.slug === 'string' &&
    typeof record.name === 'string' &&
    !('description' in record) &&
    !('content' in record)
  ) {
    const knownTag = TAG_VI[record.slug];
    if (
      targetLang === 'vi' &&
      knownTag &&
      record.name.toLowerCase() === knownTag.enName.toLowerCase()
    ) {
      record.name = knownTag.name;
    } else {
      record.name = await autoTranslateText(record.name, targetLang);
    }
  }

  // 3. Post object (has slug, title, content)
  if (
    typeof record.slug === 'string' &&
    typeof record.title === 'string' &&
    typeof record.content === 'string'
  ) {
    const knownPost = POST_VI[record.slug];
    if (
      targetLang === 'vi' &&
      knownPost &&
      record.title === knownPost.enTitle
    ) {
      record.title = knownPost.title;
      record.excerpt = knownPost.excerpt;
      record.content = knownPost.content;
    } else {
      const [tTitle, tExcerpt, tContent] = await Promise.all([
        autoTranslateText(record.title, targetLang),
        typeof record.excerpt === 'string'
          ? autoTranslateText(record.excerpt, targetLang)
          : Promise.resolve(record.excerpt),
        autoTranslateText(record.content, targetLang),
      ]);
      record.title = tTitle;
      record.excerpt = tExcerpt;
      record.content = tContent;
    }
  }

  // 4. Nested categories & tags inside Post
  if (Array.isArray(record.categories)) {
    record.categories = await Promise.all(
      record.categories.map((c) => translateDataRecursive(c, targetLang)),
    );
  }
  if (Array.isArray(record.tags)) {
    record.tags = await Promise.all(
      record.tags.map((t) => translateDataRecursive(t, targetLang)),
    );
  }

  return record;
}

export function localizationMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.vary('Accept-Language');
  const queryLang =
    typeof req.query.lang === 'string' ? req.query.lang.toLowerCase() : '';
  const acceptLang = (req.headers['accept-language'] ?? '').toLowerCase();
  const isVietnamese =
    queryLang === 'vi' || (!queryLang && acceptLang.startsWith('vi'));
  const targetLang: 'vi' | 'en' = isVietnamese ? 'vi' : 'en';

  const originalJson = res.json.bind(res);
  res.json = ((body: unknown): Response => {
    if (!body || typeof body !== 'object') {
      return originalJson(body);
    }

    void (async () => {
      try {
        const payload = { ...(body as Record<string, unknown>) };
        if (
          targetLang === 'vi' &&
          typeof payload.message === 'string' &&
          API_MESSAGE_VI[payload.message]
        ) {
          payload.message = API_MESSAGE_VI[payload.message];
        }
        if ('data' in payload && payload.data !== undefined) {
          payload.data = await translateDataRecursive(payload.data, targetLang);
        }
        originalJson(payload);
      } catch {
        originalJson(body);
      }
    })();

    return res;
  }) as Response['json'];

  next();
}
