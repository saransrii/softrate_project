import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { publicApi } from '../../services/blogService';
import ArticleCard from '../../components/blog/ArticleCard';
import SEOHead from '../../components/common/SEOHead';
import { trackEvent } from '../../utils/helpers';

export default function BlogListPage() {
  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = routeCategorySlug || searchParams.get('category') || 'all';
  const activeTag = searchParams.get('tag') || '';
  const activeSort = searchParams.get('sort') || 'latest';
  const urlSearch = searchParams.get('search') || '';
  const currentPage = Math.max(1, parseInt(searchParams.get('page'), 10) || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0, hasMore: false });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    publicApi.getCategories().then((res) => setCategories(res.items || [])).catch(() => {});
  }, []);

  // Debounce keyword search into URL params
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== urlSearch) {
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) {
          next.set('search', searchInput.trim());
          trackEvent('blog_search', { search_term: searchInput.trim() });
        } else {
          next.delete('search');
        }
        next.delete('page');
        setSearchParams(next);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, searchParams, setSearchParams]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    publicApi
      .getPosts({
        page: currentPage,
        limit: 9,
        sort: activeSort,
        ...(activeCategory !== 'all' ? { category: activeCategory } : {}),
        ...(activeTag ? { tag: activeTag } : {}),
        ...(urlSearch ? { search: urlSearch } : {})
      })
      .then((res) => {
        if (!mounted) return;
        setPosts(res.items || []);
        setPagination(res.pagination || { page: 1, totalPages: 1, totalItems: 0, hasMore: false });
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [currentPage, activeCategory, activeTag, activeSort, urlSearch]);

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function clearAllFilters() {
    setSearchInput('');
    setSearchParams({});
  }

  const currentCatObj = categories.find((c) => c.slug === activeCategory);
  const headingTitle = currentCatObj ? currentCatObj.name : 'All Technology Articles';
  const headingDesc =
    currentCatObj?.description ||
    'Browse tutorials, architectural deep-dives, and enterprise insights across all technology domains.';

  return (
    <>
      <SEOHead title={headingTitle} description={headingDesc} url={window.location.href} />

      <section className="listing-hero">
        <div className="container">
          <div className="section-eyebrow">Editorial Archive</div>
          <h1 className="hero-headline">{headingTitle}</h1>
          <p style={{ color: 'var(--text-muted)', maxWidth: 680, margin: '8px 0 0' }}>{headingDesc}</p>

          <div className="listing-controls">
            <div className="search-box-lg">
              <Search size={18} color="#6b7280" />
              <input
                type="search"
                placeholder="Search by keyword, topic, or technology..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Filter articles by keyword"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#6b7280' }}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {!routeCategorySlug && (
                <select
                  className="select-control"
                  value={activeCategory}
                  onChange={(e) => updateParam('category', e.target.value)}
                  aria-label="Filter by category"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c.slug}>
                      {c.name} ({c.postCount || 0})
                    </option>
                  ))}
                </select>
              )}

              <select
                className="select-control"
                value={activeSort}
                onChange={(e) => updateParam('sort', e.target.value)}
                aria-label="Sort articles"
              >
                <option value="latest">Latest First</option>
                <option value="trending">Most Popular</option>
              </select>
            </div>
          </div>

          <div className="category-pills" style={{ marginTop: 18 }}>
            <button
              type="button"
              className={`category-pill ${activeCategory === 'all' ? 'active' : ''}`}
              onClick={() => updateParam('category', 'all')}
            >
              All ({categories.reduce((acc, c) => acc + (c.postCount || 0), 0)})
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                className={`category-pill ${activeCategory === cat.slug ? 'active' : ''}`}
                onClick={() => updateParam('category', cat.slug)}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="main-content-section">
        <div className="container">
          <div style={{ marginBottom: 20, fontSize: '0.9rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <span>
              Showing <strong>{posts.length}</strong> of <strong>{pagination.totalItems}</strong> published articles
              {activeTag ? ` • Tag: #${activeTag}` : ''}
              {urlSearch ? ` • Search: "${urlSearch}"` : ''}
            </span>
            {(activeCategory !== 'all' || urlSearch || activeTag) && (
              <button type="button" className="btn btn-outline btn-sm" onClick={clearAllFilters}>
                Clear filters
              </button>
            )}
          </div>

          {loading ? (
            <div className="cards-grid-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="skeleton" style={{ height: 350 }} />
              ))}
            </div>
          ) : posts.length > 0 ? (
            <>
              <div className="cards-grid-3">
                {posts.map((post) => (
                  <ArticleCard key={post._id} post={post} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="pagination-bar" aria-label="Pagination">
                  <button
                    type="button"
                    className="page-btn"
                    disabled={currentPage <= 1}
                    onClick={() => updateParam('page', String(currentPage - 1))}
                  >
                    Previous
                  </button>
                  {Array.from({ length: pagination.totalPages }, (_, idx) => idx + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      className={`page-btn ${num === currentPage ? 'active' : ''}`}
                      onClick={() => updateParam('page', String(num))}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="page-btn"
                    disabled={currentPage >= pagination.totalPages}
                    onClick={() => updateParam('page', String(currentPage + 1))}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="empty-state">
              <h3 style={{ margin: '0 0 8px' }}>No matching articles found</h3>
              <p style={{ color: 'var(--text-muted)', margin: '0 0 18px' }}>
                Try adjusting your search keywords or switching to another category.
              </p>
              <button type="button" className="btn btn-primary" onClick={clearAllFilters}>
                Reset all filters
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
