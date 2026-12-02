import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { ExternalLink, FilePlus2, FileText, FolderKanban, LogOut, Tags, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function AdminLayout() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <p style={{ color: 'var(--text-muted)' }}>Verifying admin session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  async function handleLogout() {
    await logout();
    navigate('/admin/login');
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin" className="brand-logo" style={{ color: '#fff', padding: '4px 8px' }}>
          <span className="brand-mark">S</span>
          <span>Softrate CMS</span>
        </Link>

        <nav className="admin-nav">
          <NavLink to="/admin" end className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
            <FileText size={17} /> All Posts
          </NavLink>
          <NavLink to="/admin/posts/new" className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
            <FilePlus2 size={17} /> Write Article
          </NavLink>
          <NavLink to="/admin/categories" className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
            <FolderKanban size={17} /> Categories
          </NavLink>
          <NavLink to="/admin/tags" className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
            <Tags size={17} /> Tags
          </NavLink>
          <NavLink to="/admin/authors" className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}>
            <Users size={17} /> Authors
          </NavLink>
        </nav>

        <div style={{ marginTop: 'auto', borderTop: '1px solid #1e293b', paddingTop: 16, display: 'grid', gap: 10 }}>
          <div style={{ padding: '0 8px', fontSize: '0.82rem', color: '#94a3b8' }}>
            Signed in as <strong style={{ color: '#fff', display: 'block' }}>{user?.name}</strong>
          </div>
          <Link to="/" target="_blank" className="admin-nav-item">
            <ExternalLink size={16} /> View Live Blog
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="admin-nav-item"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
