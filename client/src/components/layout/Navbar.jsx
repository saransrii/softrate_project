import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import { publicApi } from '../../services/blogService';

export default function Navbar() {
  const [categories, setCategories] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    publicApi
      .getCategories()
      .then((res) => setCategories(res.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchTerm.trim();
    setMobileOpen(false);
    navigate(q ? `/blog?search=${encodeURIComponent(q)}` : '/blog');
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand-logo" onClick={() => setMobileOpen(false)}>
          <span className="brand-mark">S</span>
          <span>Softrate</span>
          <span className="brand-sub">Tech Blog</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Home
          </NavLink>
          <NavLink to="/blog" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            All Articles
          </NavLink>
          <div className="nav-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className="nav-link"
              onClick={() => setDropdownOpen((o) => !o)}
              aria-expanded={dropdownOpen}
            >
              Categories <ChevronDown size={15} />
            </button>
            {dropdownOpen && (
              <div className="dropdown-menu">
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    className="dropdown-item"
                    onClick={() => setDropdownOpen(false)}
                  >
                    <span className="cat-dot" style={{ background: cat.accentColor || '#0067FF' }} />
                    <span>{cat.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <Link to="/admin" className="nav-link">
            Admin
          </Link>
        </nav>

        <div className="header-actions">
          <form className="header-search-form" onSubmit={handleSearchSubmit}>
            <Search size={15} color="#6b7280" />
            <input
              type="search"
              placeholder="Search articles..."
              aria-label="Search articles"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </form>

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          style={{
            background: '#fff',
            borderBottom: '1px solid var(--border-light)',
            padding: '16px 24px 24px',
            boxShadow: 'var(--shadow-md)'
          }}
        >
          <form
            onSubmit={handleSearchSubmit}
            style={{ display: 'flex', gap: 8, marginBottom: 14 }}
          >
            <input
              type="search"
              className="form-input"
              placeholder="Search technology articles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Search
            </button>
          </form>
          <div style={{ display: 'grid', gap: 6 }}>
            <Link to="/" className="nav-link" onClick={() => setMobileOpen(false)}>
              Home
            </Link>
            <Link to="/blog" className="nav-link" onClick={() => setMobileOpen(false)}>
              All Articles
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/category/${cat.slug}`}
                className="nav-link"
                onClick={() => setMobileOpen(false)}
              >
                <span className="cat-dot" style={{ background: cat.accentColor || '#0067FF' }} />
                {cat.name}
              </Link>
            ))}
            <Link to="/admin" className="nav-link" onClick={() => setMobileOpen(false)}>
              Admin Portal
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
