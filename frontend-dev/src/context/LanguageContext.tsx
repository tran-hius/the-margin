import React, { createContext, useContext, useState, useCallback } from 'react';

export type Language = 'vi' | 'en';

const translations = {
  vi: {
    // Public Header & Navigation
    'nav.journal': 'Bài Viết',
    'nav.about': 'Giới Thiệu',
    'nav.search': 'Tìm Kiếm',
    'nav.studio': 'Quản Trị',
    'nav.studioLogin': 'Đăng Nhập Quản Trị',
    'nav.edition': 'Tập IV · Ấn bản 2026',

    // Public Footer
    'footer.typeset':
      'Sắp chữ bằng Newsreader & Plus Jakarta Sans. Thiết kế theo nguyên tắc lưới Thụy Sĩ.',
    'footer.taxonomyIndex': 'Chuyên Mục & Chỉ Mục',
    'footer.allEssays': 'Tất Cả Bài Viết',
    'footer.aboutAuthor': 'Về Tác Giả',
    'footer.fullSearch': 'Kho Lưu Trữ Tìm Kiếm',
    'footer.subscribed': 'Đã đăng ký! Bản tin tiếp theo sẽ gửi vào Chủ Nhật.',
    'footer.join': 'Đăng Ký',
    'footer.rights': 'Bảo lưu mọi quyền.',
    'footer.publishing': 'Xuất Bản Kỹ Thuật Số Độc Lập',
    'footer.invalidEmailTitle': 'Email Không Hợp Lệ',
    'footer.invalidEmailMsg': 'Vui lòng nhập địa chỉ email hợp lệ.',
    'footer.subscribedTitle': 'Đăng Ký Thành Công',

    // Home Page
    'home.badge': 'Tạp Chí Kỹ Thuật Số Độc Lập · Bởi',
    'home.heroTitle':
      'Kiến trúc hệ thống phần mềm, kỷ luật sắp chữ và nghệ thuật tối giản.',
    'home.base': 'Trụ Sở',
    'home.dispatches': 'Xuất Bản',
    'home.essaysOnline': 'Bài Viết Trực Tuyến',
    'home.leadDispatch': 'Bài Viết Tiêu Điểm',
    'home.readArticle': 'Đọc Bài Viết',
    'home.recentDispatches': 'Bài Viết Mới Nhất',
    'home.viewAll': 'Xem Tất Cả',
    'home.read': 'Đọc',
    'home.taxonomyTopics': 'Hệ Thống Chuyên Mục & Chủ Đề',
    'home.curatedTopics': 'Chủ Đề Chọn Lọc',
    'home.category': 'Chuyên Mục',
    'home.essaysCount': 'bài viết',
    'home.exploreTopic': 'Khám phá chủ đề',
    'home.authorColophon': 'Thông Tin Tác Giả',
    'home.readManifesto': 'Đọc tuyên ngôn & tiểu sử tác giả',

    // Blog Listing Page
    'blog.badge': 'Danh Mục Xuất Bản',
    'blog.title': 'Bài Viết & Chuyên Luận',
    'blog.subtitle':
      'Kho lưu trữ đầy đủ các bài viết chuyên sâu, ghi chép kiến trúc hệ thống và nghiên cứu thiết kế.',
    'blog.showing': 'Hiển thị',
    'blog.of': 'trên',
    'blog.essays': 'bài viết',
    'blog.searchPlaceholder': 'Tìm bài viết theo từ khóa, chủ đề, nội dung...',
    'blog.sortBy': 'Sắp xếp:',
    'blog.sortNewest': 'Mới Nhất Trước',
    'blog.sortOldest': 'Cũ Nhất Trước',
    'blog.sortViews': 'Đọc Nhiều Nhất',
    'blog.categoryLabel': 'Chuyên mục:',
    'blog.allCategories': 'Tất Cả Chuyên Mục',
    'blog.tagLabel': 'Thẻ:',
    'blog.allTags': 'Tất Cả Thẻ',
    'blog.resetFilters': 'Xóa Bộ Lọc',
    'blog.readEssay': 'Đọc Chi Tiết',
    'blog.zeroRecords': 'Không Tìm Thấy Kết Quả',
    'blog.noEssaysMatch': 'Không có bài viết nào khớp với bộ lọc hiện tại',
    'blog.tryAdjusting':
      'Hãy thử thay đổi từ khóa tìm kiếm hoặc xóa bộ lọc chuyên mục và thẻ để xem toàn bộ bài viết.',
    'blog.resetAllFilters': 'Đặt Lại Tất Cả Bộ Lọc',
    'blog.previous': 'Trang Trước',
    'blog.next': 'Trang Sau',

    // Article Detail Page
    'article.notFoundBadge': '404 Không Tìm Thấy',
    'article.notFoundTitle': 'Bài viết không tồn tại hoặc đã được lưu trữ',
    'article.notFoundDesc':
      'Bài viết bạn yêu cầu không có trong danh mục xuất bản hiện tại.',
    'article.returnIndex': 'Quay Lại Danh Sách Bài Viết',
    'article.journal': 'Bài Viết',
    'article.views': 'lượt xem',
    'article.categorizedUnder': 'Được gắn thẻ:',
    'article.prevDispatch': 'Bài Viết Trước',
    'article.nextDispatch': 'Bài Viết Tiếp Theo',
    'article.beginningArchive': 'Đầu danh mục lưu trữ',
    'article.latestPublication': 'Bài xuất bản mới nhất',
    'article.correspondence': 'Thảo Luận Độc Giả',
    'article.moderated': 'Kiểm Duyệt Nội Dung',
    'article.noComments':
      'Chưa có phản hồi nào cho bài viết này. Hãy là người đầu tiên chia sẻ góc nhìn của bạn.',
    'article.contributeTitle': 'Đóng Góp Ý Kiến Thảo Luận',
    'article.contributeDesc':
      'Tất cả bình luận sẽ được kiểm duyệt trước khi hiển thị công khai. Hoan nghênh các phản biện kỹ thuật và góc nhìn kiến trúc.',
    'article.commentQueued':
      'Cảm ơn bạn. Bình luận của bạn đã được gửi và đang chờ duyệt.',
    'article.fullName': 'Họ và Tên *',
    'article.emailAddress': 'Địa Chỉ Email *',
    'article.neverPublished': '(Không công khai)',
    'article.yourCommentary': 'Nội Dung Bình Luận *',
    'article.commentPlaceholder':
      'Chia sẻ góc nhìn kỹ thuật, phản biện hoặc nhận xét của bạn...',
    'article.submitting': 'Đang Gửi...',
    'article.submitComment': 'Gửi Bình Luận',
    'article.toc': 'Mục Lục Bài Viết',
    'article.aboutAuthor': 'Về Tác Giả',
    'article.relatedDispatches': 'Bài Viết Liên Quan',

    // Admin Layout & Auth
    'admin.loginTitle': 'Truy Cập Quản Trị Biên Tập',
    'admin.loginSubtitle':
      'Đăng nhập bằng tài khoản Quản trị viên để quản lý bài viết, chuyên mục, thẻ và thư viện ảnh.',
    'admin.emailLabel': 'Email Quản Trị',
    'admin.passwordLabel': 'Mật Khẩu',
    'admin.authenticating': 'Đang Xác Thực...',
    'admin.enterStudio': 'Đăng Nhập Hệ Thống',
    'admin.returnPublic': '← Quay Lại Trang Độc Giả',
    'admin.workspace': 'Không Gian Làm Việc',
    'admin.nav.overview': 'Tổng Quan',
    'admin.nav.articles': 'Bài Viết',
    'admin.nav.newArticle': 'Viết Bài Mới',
    'admin.nav.categories': 'Chuyên Mục',
    'admin.nav.tags': 'Thẻ (Tags)',
    'admin.nav.media': 'Thư Viện Ảnh',
    'admin.nav.comments': 'Bình Luận',
    'admin.nav.settings': 'Cài Đặt',
    'admin.publicJournal': 'Trang Công Khai',
    'admin.signOut': 'Đăng Xuất',
    'admin.editorialControl': 'Quản Trị /',
    'admin.compose': 'Viết Bài',
    'admin.liveSite': 'Xem Trang Chủ',
    'admin.draftBadge': 'bản nháp',
    'admin.toast.authSuccessTitle': 'Đăng Nhập Thành Công',
    'admin.toast.authSuccessMsg': 'Chào mừng quay trở lại Margin Studio.',
    'admin.toast.authFailTitle': 'Đăng Nhập Thất Bại',
    'admin.toast.logoutTitle': 'Đã Đăng Xuất',
    'admin.toast.logoutMsg': 'Phiên làm việc của Quản trị viên đã đóng.',

    // Admin Dashboard Overview
    'dashboard.badge': 'Báo Cáo Tổng Hợp',
    'dashboard.title': 'Vận Hành Xuất Bản',
    'dashboard.writeNew': 'Viết Bài Mới',
    'dashboard.totalEssays': 'TỔNG SỐ BÀI VIẾT',
    'dashboard.live': 'đã xuất bản',
    'dashboard.drafts': 'bản nháp',
    'dashboard.totalImpressions': 'TỔNG LƯỢT XEM',
    'dashboard.momentum': '+14.2% tăng trưởng độc giả',
    'dashboard.publicArchive': 'BÀI ĐÃ XUẤT BẢN',
    'dashboard.pubRatio': 'tỷ lệ xuất bản',
    'dashboard.readerRemarks': 'BÌNH LUẬN ĐỘC GIẢ',
    'dashboard.awaitingApproval': 'chờ phê duyệt',
    'dashboard.allReviewed': 'Đã duyệt tất cả',
    'dashboard.trajectoryTitle': 'Biểu Đồ Lượt Đọc',
    'dashboard.trajectorySubtitle':
      'Số phiên đọc duy nhất trên các bài viết đã xuất bản',
    'dashboard.days7': '7 Ngày',
    'dashboard.days30': '30 Ngày',
    'dashboard.recentArticles': 'Bài Viết Gần Đây',
    'dashboard.allArticles': 'Tất Cả Bài Viết →',
    'dashboard.edit': 'Sửa',
    'dashboard.auditLog': 'Nhật Ký Hoạt Động',
    'dashboard.liveFeed': 'Trực Tiếp',

    // 404
    'notfound.badge': 'Lỗi 404',
    'notfound.title': 'Trang Không Tồn Tại',
    'notfound.desc': 'Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển.',
    'notfound.back': 'Quay Về Trang Chủ',
  },
  en: {
    // Public Header & Navigation
    'nav.journal': 'Journal',
    'nav.about': 'About',
    'nav.search': 'Search',
    'nav.studio': 'Studio',
    'nav.studioLogin': 'Studio Login',
    'nav.edition': 'Vol. IV · Ed. 2026',

    // Public Footer
    'footer.typeset':
      'Typeset in Newsreader & Plus Jakarta Sans. Designed according to the grid principles of the Swiss School.',
    'footer.taxonomyIndex': 'Taxonomy & Index',
    'footer.allEssays': 'All Essays & Dispatches',
    'footer.aboutAuthor': 'About the Author',
    'footer.fullSearch': 'Full Search Archive',
    'footer.subscribed': 'Subscribed. The next dispatch will arrive on Sunday.',
    'footer.join': 'Join',
    'footer.rights': 'All rights reserved.',
    'footer.publishing': 'Independent Digital Publishing',
    'footer.invalidEmailTitle': 'Invalid Email',
    'footer.invalidEmailMsg': 'Please provide a valid email address for dispatch.',
    'footer.subscribedTitle': 'Dispatched to Dispatch List',

    // Home Page
    'home.badge': 'Independent Digital Journal · By',
    'home.heroTitle':
      'Software systems, typographic discipline, and the geometry of restraint.',
    'home.base': 'Base',
    'home.dispatches': 'Dispatches',
    'home.essaysOnline': 'Essays Online',
    'home.leadDispatch': 'Lead Dispatch',
    'home.readArticle': 'Read Article',
    'home.recentDispatches': 'Recent Dispatches',
    'home.viewAll': 'View All',
    'home.read': 'Read',
    'home.taxonomyTopics': 'Taxonomy & Core Topics',
    'home.curatedTopics': 'Curated Topics',
    'home.category': 'Category',
    'home.essaysCount': 'essays',
    'home.exploreTopic': 'Explore topic',
    'home.authorColophon': 'Author Colophon',
    'home.readManifesto': 'Read the author manifesto & background',

    // Blog Listing Page
    'blog.badge': 'Index of Publications',
    'blog.title': 'Essays & Dispatches',
    'blog.subtitle':
      'Complete archive of critical writing, architectural notes, and typographic studies.',
    'blog.showing': 'Showing',
    'blog.of': 'of',
    'blog.essays': 'essays',
    'blog.searchPlaceholder': 'Search essays by keyword, theme, or topic...',
    'blog.sortBy': 'Sort By:',
    'blog.sortNewest': 'Newest First',
    'blog.sortOldest': 'Oldest First',
    'blog.sortViews': 'Most Read',
    'blog.categoryLabel': 'Category:',
    'blog.allCategories': 'All Categories',
    'blog.tagLabel': 'Tag:',
    'blog.allTags': 'All Tags',
    'blog.resetFilters': 'Reset Filters',
    'blog.readEssay': 'Read Essay',
    'blog.zeroRecords': 'Zero Records Found',
    'blog.noEssaysMatch': 'No essays match the selected criteria',
    'blog.tryAdjusting':
      'Try adjusting your search query, or clear your category and tag filters to view all dispatches.',
    'blog.resetAllFilters': 'Reset All Filters',
    'blog.previous': 'Previous',
    'blog.next': 'Next',

    // Article Detail Page
    'article.notFoundBadge': '404 Not Found',
    'article.notFoundTitle': 'This dispatch does not exist or has been archived',
    'article.notFoundDesc':
      'The requested essay could not be located in our publication index.',
    'article.returnIndex': 'Return to Journal Index',
    'article.journal': 'Journal',
    'article.views': 'views',
    'article.categorizedUnder': 'Categorized under:',
    'article.prevDispatch': 'Previous Dispatch',
    'article.nextDispatch': 'Subsequent Dispatch',
    'article.beginningArchive': 'Beginning of archived dispatches',
    'article.latestPublication': 'Latest publication',
    'article.correspondence': 'Editorial Correspondence',
    'article.moderated': 'Moderated Discussion',
    'article.noComments':
      'No reader correspondence has been published for this dispatch yet. Be the first to contribute.',
    'article.contributeTitle': 'Contribute to the Discussion',
    'article.contributeDesc':
      'All submissions are held for human review before appearing publicly. Constructive critiques and architectural reflections welcome.',
    'article.commentQueued':
      'Thank you. Your commentary has been queued for editorial approval.',
    'article.fullName': 'Full Name *',
    'article.emailAddress': 'Email Address *',
    'article.neverPublished': '(Never published)',
    'article.yourCommentary': 'Your Commentary *',
    'article.commentPlaceholder':
      'Share your technical critique, counter-argument, or reflection...',
    'article.submitting': 'Transmitting...',
    'article.submitComment': 'Submit Commentary',
    'article.toc': 'Table of Contents',
    'article.aboutAuthor': 'About the Author',
    'article.relatedDispatches': 'Related Dispatches',

    // Admin Layout & Auth
    'admin.loginTitle': 'Editorial Command Access',
    'admin.loginSubtitle':
      'Sign in with your administrator credentials to manage dispatches, taxonomy, and media.',
    'admin.emailLabel': 'Admin Email',
    'admin.passwordLabel': 'Password',
    'admin.authenticating': 'Authenticating...',
    'admin.enterStudio': 'Enter Studio',
    'admin.returnPublic': '← Return to Public Journal',
    'admin.workspace': 'Workspace',
    'admin.nav.overview': 'Overview',
    'admin.nav.articles': 'Articles',
    'admin.nav.newArticle': 'New Article',
    'admin.nav.categories': 'Categories',
    'admin.nav.tags': 'Tags',
    'admin.nav.media': 'Media Library',
    'admin.nav.comments': 'Comments',
    'admin.nav.settings': 'Settings',
    'admin.publicJournal': 'Public Journal',
    'admin.signOut': 'Sign Out',
    'admin.editorialControl': 'Editorial Control /',
    'admin.compose': 'Compose',
    'admin.liveSite': 'Live Site',
    'admin.draftBadge': 'draft',
    'admin.toast.authSuccessTitle': 'Authenticated',
    'admin.toast.authSuccessMsg': 'Welcome back to Margin Studio.',
    'admin.toast.authFailTitle': 'Authentication Failed',
    'admin.toast.logoutTitle': 'Signed Out',
    'admin.toast.logoutMsg': 'Admin session closed.',

    // Admin Dashboard Overview
    'dashboard.badge': 'Executive Summary',
    'dashboard.title': 'Publication Operations',
    'dashboard.writeNew': 'Write New Article',
    'dashboard.totalEssays': 'TOTAL ESSAYS',
    'dashboard.live': 'live',
    'dashboard.drafts': 'drafts',
    'dashboard.totalImpressions': 'TOTAL IMPRESSIONS',
    'dashboard.momentum': '+14.2% readership momentum',
    'dashboard.publicArchive': 'PUBLIC ARCHIVE',
    'dashboard.pubRatio': 'publication ratio',
    'dashboard.readerRemarks': 'READER REMARKS',
    'dashboard.awaitingApproval': 'awaiting approval',
    'dashboard.allReviewed': 'All reviewed',
    'dashboard.trajectoryTitle': 'Readership Trajectory',
    'dashboard.trajectorySubtitle':
      'Unique readership sessions across verified dispatches',
    'dashboard.days7': '7 Days',
    'dashboard.days30': '30 Days',
    'dashboard.recentArticles': 'Recent Articles',
    'dashboard.allArticles': 'All Articles →',
    'dashboard.edit': 'Edit',
    'dashboard.auditLog': 'Audit Log & Activity',
    'dashboard.liveFeed': 'Live Feed',

    // 404
    'notfound.badge': 'Error 404',
    'notfound.title': 'Page Outside The Margin',
    'notfound.desc':
      'The coordinate you requested does not exist or has been relocated.',
    'notfound.back': 'Return to Front Page',
  },
} as const;

export type TranslationKey = keyof typeof translations.vi;

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey) => string;
  locale: string;
}

const LANGUAGE_STORAGE_KEY = 'vibe_blog_language_v1';

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined,
);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'en' || saved === 'vi') return saved;
    } catch {
      // ignore storage errors
    }
    return 'vi'; // Mặc định Tiếng Việt
  });

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next = prev === 'vi' ? 'en' : 'vi';
      try {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => {
      return translations[language][key] ?? translations.en[key] ?? key;
    },
    [language],
  );

  const locale = language === 'vi' ? 'vi-VN' : 'en-US';

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, toggleLanguage, t, locale }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextValue => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
};
