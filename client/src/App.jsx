import { useEffect } from 'react';
import { BrowserRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { initAnalytics, trackPageView } from './utils/helpers';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import AdminLayout from './components/layout/AdminLayout';
import HomePage from './pages/public/HomePage';
import BlogListPage from './pages/public/BlogListPage';
import BlogDetailPage from './pages/public/BlogDetailPage';
import NotFoundPage from './pages/public/NotFoundPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import DashboardPostsPage from './pages/admin/DashboardPostsPage';
import PostEditorPage from './pages/admin/PostEditorPage';
import { AuthorsAdminPage, CategoriesAdminPage, TagsAdminPage } from './pages/admin/TaxonomiesPage';

function PublicLayout() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <div style={{ flex: 1 }}>
        <Outlet />
      </div>
      <Footer />
    </div>
  );
}

function AnalyticsTracker() {
  const location = useLocation();
  useEffect(() => {
    initAnalytics();
  }, []);
  useEffect(() => {
    trackPageView(`${location.pathname}${location.search}`, document.title);
  }, [location]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AnalyticsTracker />
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/blog" element={<BlogListPage />} />
              <Route path="/category/:slug" element={<BlogListPage />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
            </Route>

            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<DashboardPostsPage />} />
              <Route path="posts/new" element={<PostEditorPage />} />
              <Route path="posts/edit/:id" element={<PostEditorPage />} />
              <Route path="categories" element={<CategoriesAdminPage />} />
              <Route path="tags" element={<TagsAdminPage />} />
              <Route path="authors" element={<AuthorsAdminPage />} />
            </Route>

            <Route element={<PublicLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
