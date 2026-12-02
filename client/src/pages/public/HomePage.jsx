import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Flame, Search, TrendingUp } from 'lucide-react';
import { publicApi } from '../../services/blogService';
import { formatDate } from '../../utils/helpers';
import ArticleCard from '../../components/blog/ArticleCard';
import SEOHead from '../../components/common/SEOHead';

export default function HomePage() {
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [trending, setTrending] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    async function loadInitial() {
      try {
        const [featRes, latestRes, trendRes, catRes] = await Promise.all([
          publicApi.getPosts({ featured: 'true', limit: 4 }),
          publicApi.getPosts({ limit: 6 }),
          publicApi.getTrending(5),
          publicApi.getCategories()
        ]);
        if (!mounted) return;
        setFeatured(featRes.items || []);
        setLatest(latestRes.items || []);
        setTrending(trendRes.items || []);
        setCategories(catRes.items || []);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      mounted = false;
    };
  }, []);

  async function handleCategoryFilter(slug) {
    setSelectedCat(slug);
    const res = await publicApi.getPosts({
      limit: 6,
      ...(slug !== 'all' ? { category: slug } : {})
    });
    setLatest(res.items || []);
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/blog?search=${encodeURIComponent(q)}` : '/blog');
  }

  const primaryHero = featured[0] || latest[0];
  const secondaryFeatured = (featured.length > 1 ? featured.slice(1, 4) : latest.slice(1, 4));

  return (
    <>
      <SEOHead
        title="Technology, Engineering & Innovation Insights"
        description="Explore deep technical guides on software development, AI & ML, cloud computing, cybersecurity, and engineering leadership."
        url={window.location.href}
      />

      {/* Hero / Featured Section */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-header-row">
            <div>
              <div className="section-eyebrow">Softrate Engineering &amp; Insights</div>
              <h1 className="hero-headline">Perspectives shaping modern technology.</h1>
            </div>
            <form className="search-box-lg" onSubmit={handleSearchSubmit} style={{ maxWidth: 340 }}>
              <Search size={17} color="#6b7280" />
              <input
                type="search"
                placeholder="Search tutorials, cloud, AI..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search blog articles"
              />
            </form>
          </div>

          {loading ? (
            <div className="featured-grid">
              <div className="skeleton" style={{ height: 420 }} />
              <div style={{ display: 'grid', gap: 16 }}>
                <div className="skeleton" style={{ height: 128 }} />
                <div className="skeleton" style={{ height: 128 }} />
                <div className="skeleton" style={{ height: 128 }} />
              </div>
            </div>
          ) : primaryHero ? (
            <div className="featured-grid">
              <article className="featured-primary">
                <Link to={`/blog/${primaryHero.slug}`} className="thumb-wrap">
                  <img
                    src={primaryHero.featuredImage?.url || '/covers/cover-software.svg'}
                    alt={primaryHero.featuredImage?.alt || primaryHero.title}
                  />
                </Link>
                <div className="featured-primary-body">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    {primaryHero.category && (
                      <Link
                        to={`/category/${primaryHero.category.slug}`}
                        className="category-badge"
                        style={{
                          background: `${primaryHero.category.accentColor || '#0067FF'}15`,
                          color: primaryHero.category.accentColor || '#0067FF'
                        }}
                      >
                        Featured • {primaryHero.category.name}
                      </Link>
                    )}
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={14} /> {primaryHero.readingTimeMinutes || 1} min read
                    </span>
                  </div>
                  <Link to={`/blog/${primaryHero.slug}`}>
                    <h2 className="featured-primary-title">{primaryHero.title}</h2>
                  </Link>
                  <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.96rem', lineHeight: 1.6 }}>
                    {primaryHero.excerpt}
                  </p>
                  <div className="article-meta" style={{ borderTop: '1px solid var(--border-light)' }}>
                    <div className="author-mini">
                      {primaryHero.author?.avatarUrl && (
                        <img
                          src={primaryHero.author.avatarUrl}
                          alt={primaryHero.author.name}
                          className="author-avatar"
                        />
                      )}
                      <span>{primaryHero.author?.name}</span>
                    </div>
                    <span>{formatDate(primaryHero.publishedAt)}</span>
                  </div>
                </div>
              </article>

              <div className="featured-secondary-stack">
                {secondaryFeatured.map((item) => (
                  <article key={item._id} className="featured-secondary-card">
                    <Link to={`/blog/${item.slug}`} className="featured-secondary-thumb">
                      <img
                        src={item.featuredImage?.url || '/covers/cover-software.svg'}
                        alt={item.featuredImage?.alt || item.title}
                      />
                    </Link>
                    <div>
                      {item.category && (
                        <span
                          className="category-badge"
                          style={{
                            background: `${item.category.accentColor || '#0067FF'}15`,
                            color: item.category.accentColor || '#0067FF'
                          }}
                        >
                          {item.category.name}
                        </span>
                      )}
                      <Link to={`/blog/${item.slug}`}>
                        <h3 className="featured-secondary-title">{item.title}</h3>
                      </Link>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {item.author?.name} • {item.readingTimeMinutes || 1} min read
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Category Filter Strip */}
      <section className="category-strip-section" aria-label="Blog categories">
        <div className="container">
          <div className="category-pills">
            <button
              type="button"
              className={`category-pill ${selectedCat === 'all' ? 'active' : ''}`}
              onClick={() => handleCategoryFilter('all')}
            >
              All Topics
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                className={`category-pill ${selectedCat === cat.slug ? 'active' : ''}`}
                onClick={() => handleCategoryFilter(cat.slug)}
              >
                <span
                  className="cat-dot"
                  style={{ background: selectedCat === cat.slug ? '#fff' : cat.accentColor || '#0067FF' }}
                />
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Posts + Trending Sidebar */}
      <section className="main-content-section">
        <div className="container home-two-col">
          <div>
            <div className="section-header">
              <h2 className="section-title">
                {selectedCat === 'all'
                  ? 'Latest Articles'
                  : categories.find((c) => c.slug === selectedCat)?.name || 'Filtered Articles'}
              </h2>
              <Link to={selectedCat === 'all' ? '/blog' : `/category/${selectedCat}`} className="btn btn-outline btn-sm">
                View all <ArrowRight size={15} />
              </Link>
            </div>

            {loading ? (
              <div className="cards-grid-2">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="skeleton" style={{ height: 340 }} />
                ))}
              </div>
            ) : latest.length > 0 ? (
              <div className="cards-grid-2">
                {latest.map((post) => (
                  <ArticleCard key={post._id} post={post} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p style={{ margin: '0 0 12px', color: 'var(--text-muted)' }}>
                  No published articles found in this category yet.
                </p>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleCategoryFilter('all')}>
                  Show all topics
                </button>
              </div>
            )}
          </div>

          <aside className="sidebar-stack">
            <div className="sidebar-card">
              <h3 className="sidebar-card-title">
                <TrendingUp size={18} color="#e43b2c" /> Trending Articles
              </h3>
              <div className="trending-list">
                {trending.map((post, idx) => (
                  <div key={post._id} className="trending-item">
                    <span className="trending-rank">{String(idx + 1).padStart(2, '0')}</span>
                    <div>
                      <Link to={`/blog/${post.slug}`}>
                        <h4 className="trending-title">{post.title}</h4>
                      </Link>
                      <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span>{post.category?.name}</span>
                        <span>•</span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Flame size={12} color="#d97706" /> {post.viewCount || 0} reads
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="sidebar-card">
              <h3 className="sidebar-card-title">Explore Categories</h3>
              <div className="category-directory">
                {categories.map((cat) => (
                  <Link key={cat._id} to={`/category/${cat.slug}`} className="category-dir-row">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span className="cat-dot" style={{ background: cat.accentColor || '#0067FF' }} />
                      {cat.name}
                    </span>
                    <span className="count-pill">{cat.postCount || 0}</span>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
