import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { BlogProvider } from './context/BlogContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';

// Layouts
import { PublicLayout } from './layouts/PublicLayout';
import { AdminLayout } from './layouts/AdminLayout';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { BlogListingPage } from './pages/public/BlogListingPage';
import { ArticleDetailPage } from './pages/public/ArticleDetailPage';
import { AboutPage } from './pages/public/AboutPage';
import { SearchPage } from './pages/public/SearchPage';
import { ArchivePage } from './pages/public/ArchivePage';
import { SeriesListPage } from './pages/public/SeriesListPage';
import { SeriesDetailPage } from './pages/public/SeriesDetailPage';
import { TaxonomyPage } from './pages/public/TaxonomyPage';
import { ReadingListPage } from './pages/public/ReadingListPage';

// Admin Pages
import { DashboardOverviewPage } from './pages/admin/DashboardOverviewPage';
import { PostsManagementPage } from './pages/admin/PostsManagementPage';
import { CreatePostPage } from './pages/admin/CreatePostPage';
import { EditPostPage } from './pages/admin/EditPostPage';
import { CategoriesPage } from './pages/admin/CategoriesPage';
import { TagsPage } from './pages/admin/TagsPage';
import { MediaLibraryPage } from './pages/admin/MediaLibraryPage';
import { CommentsPage } from './pages/admin/CommentsPage';
import { SettingsPage } from './pages/admin/SettingsPage';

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
    <LanguageProvider>
      <ToastProvider>
        <BlogProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Reading Experience */}
              <Route path="/" element={<PublicLayout />}>
                <Route index element={<HomePage />} />
                <Route path="blog" element={<BlogListingPage />} />
                <Route path="blog/:slug" element={<ArticleDetailPage />} />
                <Route path="archive" element={<ArchivePage />} />
                <Route path="series" element={<SeriesListPage />} />
                <Route path="series/:slug" element={<SeriesDetailPage />} />
                <Route path="categories/:slug" element={<TaxonomyPage mode="category" />} />
                <Route path="tags/:slug" element={<TaxonomyPage mode="tag" />} />
                <Route path="reading-list" element={<ReadingListPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="search" element={<SearchPage />} />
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
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </BlogProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}

export default App;
