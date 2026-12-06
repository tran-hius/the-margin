import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './lib/queryClient';
import { BlogProvider } from './context/BlogContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';

// Public shell & landing page kept eager for fast initial paint
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/public/HomePage';

// Route-based Code Splitting (Public heavy pages & full Admin Studio)
const DraftPreviewPage = lazy(() =>
  import('./pages/public/DraftPreviewPage').then((m) => ({
    default: m.DraftPreviewPage,
  })),
);
const NewsletterStatusPage = lazy(() =>
  import('./pages/public/NewsletterStatusPage').then((m) => ({
    default: m.NewsletterStatusPage,
  })),
);
const SubscribersPage = lazy(() =>
  import('./pages/admin/SubscribersPage').then((m) => ({
    default: m.SubscribersPage,
  })),
);
const ArchivePage = lazy(() =>
  import('./pages/public/ArchivePage').then((m) => ({
    default: m.ArchivePage,
  })),
);
const SeriesListPage = lazy(() =>
  import('./pages/public/SeriesListPage').then((m) => ({
    default: m.SeriesListPage,
  })),
);
const SeriesDetailPage = lazy(() =>
  import('./pages/public/SeriesDetailPage').then((m) => ({
    default: m.SeriesDetailPage,
  })),
);
const TaxonomyPage = lazy(() =>
  import('./pages/public/TaxonomyPage').then((m) => ({
    default: m.TaxonomyPage,
  })),
);
const ReadingListPage = lazy(() =>
  import('./pages/public/ReadingListPage').then((m) => ({
    default: m.ReadingListPage,
  })),
);
const BlogListingPage = lazy(() =>
  import('./pages/public/BlogListingPage').then((m) => ({
    default: m.BlogListingPage,
  })),
);
const ArticleDetailPage = lazy(() =>
  import('./pages/public/ArticleDetailPage').then((m) => ({
    default: m.ArticleDetailPage,
  })),
);
const AboutPage = lazy(() =>
  import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage })),
);
const SearchPage = lazy(() =>
  import('./pages/public/SearchPage').then((m) => ({ default: m.SearchPage })),
);

const AdminLayout = lazy(() =>
  import('./layouts/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const DashboardOverviewPage = lazy(() =>
  import('./pages/admin/DashboardOverviewPage').then((m) => ({
    default: m.DashboardOverviewPage,
  })),
);
const PostsManagementPage = lazy(() =>
  import('./pages/admin/PostsManagementPage').then((m) => ({
    default: m.PostsManagementPage,
  })),
);
const CreatePostPage = lazy(() =>
  import('./pages/admin/CreatePostPage').then((m) => ({
    default: m.CreatePostPage,
  })),
);
const EditPostPage = lazy(() =>
  import('./pages/admin/EditPostPage').then((m) => ({
    default: m.EditPostPage,
  })),
);
const CategoriesPage = lazy(() =>
  import('./pages/admin/CategoriesPage').then((m) => ({
    default: m.CategoriesPage,
  })),
);
const TagsPage = lazy(() =>
  import('./pages/admin/TagsPage').then((m) => ({ default: m.TagsPage })),
);
const MediaLibraryPage = lazy(() =>
  import('./pages/admin/MediaLibraryPage').then((m) => ({
    default: m.MediaLibraryPage,
  })),
);
const CommentsPage = lazy(() =>
  import('./pages/admin/CommentsPage').then((m) => ({
    default: m.CommentsPage,
  })),
);
const SettingsPage = lazy(() =>
  import('./pages/admin/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
);

const PageFallback = () => (
  <div className="max-w-4xl mx-auto px-4 py-24 text-center">
    <div className="inline-flex items-center gap-2 text-xs font-editorial-mono uppercase tracking-widest text-[#8E8F96]">
      <span className="w-2 h-2 bg-[#C93B2B] animate-pulse" />
      <span>Loading...</span>
    </div>
  </div>
);

// 404 Page
const NotFoundPage = () => {
  const { t } = useLanguage();
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
      <span className="text-xs font-editorial-mono uppercase tracking-widest text-[#C93B2B]">
        {t('notfound.badge')}
      </span>
      <h1 className="text-4xl font-bold font-editorial-serif text-[#111215]">
        {t('notfound.title')}
      </h1>
      <p className="text-base font-editorial-serif text-[#585960]">
        {t('notfound.desc')}
      </p>
      <div className="pt-4">
        <Link
          to="/"
          className="px-5 py-2.5 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider transition-colors inline-block"
        >
          {t('notfound.back')}
        </Link>
      </div>
    </div>
  );
};

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ToastProvider>
          <BlogProvider>
            <BrowserRouter>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  {/* Public Reading Experience */}
                  <Route path="/" element={<PublicLayout />}>
                    <Route index element={<HomePage />} />
                    <Route path="blog" element={<BlogListingPage />} />
                    <Route path="blog/:slug" element={<ArticleDetailPage />} />
                    <Route path="archive" element={<ArchivePage />} />
                    <Route path="series" element={<SeriesListPage />} />
                    <Route path="series/:slug" element={<SeriesDetailPage />} />
                    <Route
                      path="categories/:slug"
                      element={<TaxonomyPage mode="category" />}
                    />
                    <Route
                      path="tags/:slug"
                      element={<TaxonomyPage mode="tag" />}
                    />
                    <Route path="reading-list" element={<ReadingListPage />} />
                    <Route path="about" element={<AboutPage />} />
                    <Route path="search" element={<SearchPage />} />
                    <Route path="preview/:token" element={<DraftPreviewPage />} />
                    <Route
                      path="newsletter/confirm/:token"
                      element={<NewsletterStatusPage action="confirm" />}
                    />
                    <Route
                      path="newsletter/unsubscribe/:token"
                      element={<NewsletterStatusPage action="unsubscribe" />}
                    />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>

                  {/* Admin Command Studio */}
                  <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<DashboardOverviewPage />} />
                    <Route path="posts" element={<PostsManagementPage />} />
                    <Route path="posts/create" element={<CreatePostPage />} />
                    <Route path="posts/:id/edit" element={<EditPostPage />} />
                    <Route path="categories" element={<CategoriesPage />} />
                    <Route path="tags" element={<TagsPage />} />
                    <Route path="media" element={<MediaLibraryPage />} />
                    <Route path="comments" element={<CommentsPage />} />
                    <Route path="subscribers" element={<SubscribersPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </BlogProvider>
        </ToastProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
