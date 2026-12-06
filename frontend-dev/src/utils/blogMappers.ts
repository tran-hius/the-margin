import type {
  ActivityItem,
  AuditLogEntry,
  BlogSettings,
  Category,
  Comment,
  CommentStatus,
  Post,
  PostStatus,
  Tag,
} from '../types/blog';
import { initialSettings } from '../data/seedData';
import type {
  BackendCategory,
  BackendComment,
  BackendCommentStatus,
  BackendPost,
  BackendTag,
} from '../services/apiClient';
import type { Language } from '../context/LanguageContext';

export function formatReadingTime(
  minutes: number | undefined,
  content: string,
  lang: Language = 'vi',
): string {
  const computedMinutes =
    minutes && minutes > 0
      ? minutes
      : Math.max(1, Math.ceil(content.trim().split(/\s+/).filter(Boolean).length / 200));
  return lang === 'vi'
    ? `${computedMinutes} phút đọc`
    : `${computedMinutes} min read`;
}

export const VI_SETTINGS_OVERRIDES: Partial<BlogSettings> = {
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

export function normalizeSettings(
  partial?: Partial<BlogSettings> | null,
): BlogSettings {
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

export function localizeBaseSettings(
  rawSettings: BlogSettings,
  language: Language,
): BlogSettings {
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
        safeRaw.newsletterDescription === initialSettings.newsletterDescription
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
      safeRaw.newsletterHeadline === VI_SETTINGS_OVERRIDES.newsletterHeadline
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
        JSON.stringify(safeRaw.about.skills) === JSON.stringify(viAbout.skills)
          ? enAbout.skills
          : safeRaw.about.skills,
      readingList:
        JSON.stringify(safeRaw.about.readingList) ===
        JSON.stringify(viAbout.readingList)
          ? enAbout.readingList
          : safeRaw.about.readingList,
    },
  };
}

export function mapBackendCategory(cat: BackendCategory): Category {
  return {
    id: String(cat.id),
    name: cat.name,
    slug: cat.slug,
    description: cat.description ?? '',
  };
}

export function mapBackendTag(tag: BackendTag): Tag {
  return {
    id: String(tag.id),
    name: tag.name,
    slug: tag.slug,
  };
}

export function mapBackendPost(
  bPost: BackendPost,
  currentSettings: BlogSettings,
  fallbackCategoryId: string,
  language: Language,
): Post {
  const firstCatId = bPost.categories?.[0]?.id
    ? String(bPost.categories[0].id)
    : fallbackCategoryId;
  const postTagNames = bPost.tags?.map((t) => t.name) ?? [];
  const status: PostStatus =
    bPost.status === 'PUBLISHED' ? 'published' : 'draft';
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
    coverCaption: bPost.coverCaption ?? undefined,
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
    updatedAt: bPost.updatedAt,
    readingTime: formatReadingTime(
      bPost.readingTimeMinutes,
      bPost.content,
      language,
    ),
    readingTimeMinutes: bPost.readingTimeMinutes ?? undefined,
    wordCount: bPost.wordCount ?? undefined,
    views: Number(bPost.viewsCount ?? 0),
    featured: Boolean(bPost.isFeatured),
    seriesName: bPost.seriesName ?? undefined,
    seriesOrder:
      bPost.seriesOrder !== null && bPost.seriesOrder !== undefined
        ? Number(bPost.seriesOrder)
        : undefined,
    seo: {
      metaTitle: bPost.metaTitle || bPost.title,
      metaDescription: bPost.metaDescription || subtitle,
      canonicalUrl: bPost.canonicalUrl ?? undefined,
    },
  };
}

export function toFrontendCommentStatus(
  status: BackendCommentStatus,
): CommentStatus {
  switch (status) {
    case 'APPROVED':
      return 'approved';
    case 'REJECTED':
      return 'rejected';
    case 'SPAM':
      return 'spam';
    default:
      return 'pending';
  }
}

export function toBackendCommentStatus(
  status: CommentStatus,
): BackendCommentStatus {
  switch (status) {
    case 'approved':
      return 'APPROVED';
    case 'rejected':
      return 'REJECTED';
    case 'spam':
      return 'SPAM';
    default:
      return 'PENDING';
  }
}

export function mapBackendComment(bComment: BackendComment): Comment {
  return {
    id: String(bComment.id),
    postId: String(bComment.postId),
    parentId:
      bComment.parentId !== null && bComment.parentId !== undefined
        ? String(bComment.parentId)
        : null,
    authorName: bComment.authorName,
    authorEmail: bComment.authorEmail,
    authorAvatar: bComment.authorAvatar ?? undefined,
    content: bComment.content,
    createdAt: bComment.createdAt,
    updatedAt: bComment.updatedAt,
    status: toFrontendCommentStatus(bComment.status),
    isAdminReply: Boolean(bComment.isAdminReply),
    postTitle: bComment.postTitle,
    postSlug: bComment.postSlug,
    replies: bComment.replies?.map(mapBackendComment) ?? [],
  };
}

export function mapAuditLogToActivity(
  log: AuditLogEntry,
  language: Language,
): ActivityItem {
  const isVi = language === 'vi';
  const meta = log.metadata ?? {};
  const titleStr = typeof meta.title === 'string' ? `"${meta.title}"` : '';
  const nameStr =
    typeof meta.name === 'string'
      ? `"${meta.name}"`
      : typeof meta.authorName === 'string'
        ? meta.authorName
        : '';

  const labelMap: Record<
    string,
    {
      type: ActivityItem['type'];
      en: string;
      vi: string;
      desc: string;
      link?: string;
    }
  > = {
    'post.published': {
      type: 'post_published',
      en: 'Article published',
      vi: 'Đã xuất bản bài viết',
      desc: titleStr || `Post #${log.entityId ?? ''}`,
      link: log.entityId ? `/admin/posts/${log.entityId}/edit` : undefined,
    },
    'post.unpublished': {
      type: 'post_updated',
      en: 'Article moved to draft',
      vi: 'Đã chuyển bài viết sang bản nháp',
      desc: titleStr || `Post #${log.entityId ?? ''}`,
      link: log.entityId ? `/admin/posts/${log.entityId}/edit` : undefined,
    },
    'post.created': {
      type: 'post_created',
      en: 'Draft created',
      vi: 'Đã tạo bản nháp mới',
      desc: titleStr || `Post #${log.entityId ?? ''}`,
      link: log.entityId ? `/admin/posts/${log.entityId}/edit` : undefined,
    },
    'post.updated': {
      type: 'post_updated',
      en: 'Article updated',
      vi: 'Đã cập nhật bài viết',
      desc: titleStr || `Post #${log.entityId ?? ''}`,
      link: log.entityId ? `/admin/posts/${log.entityId}/edit` : undefined,
    },
    'post.deleted': {
      type: 'post_updated',
      en: 'Article deleted',
      vi: 'Đã xóa bài viết',
      desc: titleStr || `Post #${log.entityId ?? ''}`,
    },
    'comment.submitted': {
      type: 'comment_added',
      en: 'Reader submitted comment',
      vi: 'Độc giả gửi bình luận mới',
      desc: `${nameStr}${typeof meta.postTitle === 'string' ? ` — ${meta.postTitle}` : ''}`,
      link: '/admin/comments',
    },
    'comment.status_updated': {
      type: 'comment_added',
      en: 'Comment moderated',
      vi: 'Đã kiểm duyệt bình luận',
      desc: `${nameStr} → ${String(meta.toStatus ?? '')}`,
      link: '/admin/comments',
    },
    'comment.admin_replied': {
      type: 'comment_added',
      en: 'Author replied to comment',
      vi: 'Tác giả đã phản hồi bình luận',
      desc:
        typeof meta.repliedTo === 'string'
          ? `Replied to ${meta.repliedTo}`
          : `Comment #${log.entityId ?? ''}`,
      link: '/admin/comments',
    },
    'comment.deleted': {
      type: 'comment_added',
      en: 'Comment deleted',
      vi: 'Đã xóa bình luận',
      desc: nameStr || `Comment #${log.entityId ?? ''}`,
      link: '/admin/comments',
    },
    'category.created': {
      type: 'category_created',
      en: 'Category created',
      vi: 'Đã thêm chuyên mục mới',
      desc: nameStr || `Category #${log.entityId ?? ''}`,
      link: '/admin/categories',
    },
    'category.updated': {
      type: 'category_created',
      en: 'Category updated',
      vi: 'Đã cập nhật chuyên mục',
      desc: nameStr || `Category #${log.entityId ?? ''}`,
      link: '/admin/categories',
    },
    'category.deleted': {
      type: 'category_created',
      en: 'Category deleted',
      vi: 'Đã xóa chuyên mục',
      desc: `Category #${log.entityId ?? ''}`,
      link: '/admin/categories',
    },
    'settings.updated': {
      type: 'settings_updated',
      en: 'Settings updated',
      vi: 'Đã cập nhật cài đặt tạp chí',
      desc: isVi ? 'Cập nhật cấu hình hệ thống' : 'Editorial configuration updated',
      link: '/admin/settings',
    },
    'auth.login': {
      type: 'settings_updated',
      en: 'Admin signed in',
      vi: 'Quản trị viên đã đăng nhập',
      desc:
        typeof meta.email === 'string'
          ? meta.email
          : log.adminEmail ?? 'Admin session started',
    },
  };

  const mapped = labelMap[log.action];
  if (mapped) {
    return {
      id: `audit-${log.id}`,
      type: mapped.type,
      title: isVi ? mapped.vi : mapped.en,
      description: mapped.desc,
      timestamp: log.createdAt,
      link: mapped.link,
    };
  }

  return {
    id: `audit-${log.id}`,
    type: 'settings_updated',
    title: log.action,
    description: `${log.entityType}${log.entityId ? ` #${log.entityId}` : ''}`,
    timestamp: log.createdAt,
  };
}
