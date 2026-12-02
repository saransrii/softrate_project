import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, ExternalLink, Plus, Search, Star, Trash2 } from 'lucide-react';
import { adminApi } from '../../services/blogService';
import { formatDate } from '../../utils/helpers';
import { useToast } from '../../context/ToastContext';

export default function DashboardPostsPage() {
  const { addToast } = useToast();
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, postsRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.listPosts({ status: statusFilter, search, limit: 30 })
      ]);
      setStats(statsRes.stats);
      setPosts(postsRes.items || []);
    } catch {
      addToast('Failed to load dashboard posts', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleToggleFeatured(post) {
    try {
      await adminApi.toggleFeatured(post._id, { isFeatured: !post.isFeatured });
      addToast(post.isFeatured ? 'Removed from featured' : 'Marked as featured', 'success');
      loadData();
    } catch {
      addToast('Could not update featured state', 'error');
    }
  }

  async function handleQuickPublish(post) {
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      await adminApi.updatePostStatus(post._id, { status: nextStatus });
      addToast(`Article moved to ${nextStatus}`, 'success');
      loadData();
    } catch {
      addToast('Failed to update article status', 'error');
    }
  }

  async function handleDelete(post) {
    if (!window.confirm(`Delete "${post.title}" permanently?`)) return;
    try {
      await adminApi.deletePost(post._id);
      addToast('Article deleted', 'success');
      loadData();
    } catch {
      addToast('Failed to delete article', 'error');
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
            Editorial Dashboard
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Manage drafts, scheduled releases, featured articles, and SEO metadata.
          </p>
        </div>
        <Link to="/admin/posts/new" className="btn btn-primary">
          <Plus size={17} /> New Article
        </Link>
      </div>

      {stats && (
        <div className="admin-stats-grid">
          <div className="stat-card">
            <div className="stat-label">Published Articles</div>
            <div className="stat-value">{stats.publishedCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Drafts</div>
            <div className="stat-value">{stats.draftCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Scheduled</div>
            <div className="stat-value">{stats.scheduledCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Reads</div>
            <div className="stat-value">{stats.totalViews.toLocaleString()}</div>
          </div>
        </div>
      )}

      <div className="panel-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
          <div className="category-pills" style={{ paddingBottom: 0 }}>
            {['all', 'published', 'draft', 'scheduled'].map((st) => (
              <button
                key={st}
                type="button"
                className={`category-pill ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
                style={{ textTransform: 'capitalize' }}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="search-box-lg" style={{ maxWidth: 300 }}>
            <Search size={16} color="#6b7280" />
            <input
              type="search"
              placeholder="Filter posts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Article</th>
                <th>Category</th>
                <th>Author</th>
                <th>Status</th>
                <th>Featured</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    Loading articles...
                  </td>
                </tr>
              ) : posts.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    No articles match your filter.
                  </td>
                </tr>
              ) : (
                posts.map((post) => (
                  <tr key={post._id}>
                    <td>
                      <div style={{ fontWeight: 600, maxWidth: 320 }}>{post.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>/blog/{post.slug}</div>
                    </td>
                    <td>{post.category?.name || '—'}</td>
                    <td>{post.author?.name || '—'}</td>
                    <td>
                      <span className={`status-pill status-${post.status}`}>{post.status}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Toggle Featured"
                        onClick={() => handleToggleFeatured(post)}
                      >
                        <Star
                          size={16}
                          fill={post.isFeatured ? '#f59e0b' : 'none'}
                          color={post.isFeatured ? '#f59e0b' : '#9ca3af'}
                        />
                      </button>
                    </td>
                    <td style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {post.status === 'scheduled'
                        ? `Sched: ${formatDate(post.scheduledAt)}`
                        : formatDate(post.publishedAt || post.updatedAt)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to={`/admin/posts/edit/${post._id}`} className="icon-btn" title="Edit">
                          <Edit3 size={15} />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleQuickPublish(post)}
                        >
                          {post.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        {post.status === 'published' && (
                          <Link to={`/blog/${post.slug}`} target="_blank" className="icon-btn" title="View Live">
                            <ExternalLink size={15} />
                          </Link>
                        )}
                        <button
                          type="button"
                          className="icon-btn"
                          title="Delete"
                          onClick={() => handleDelete(post)}
                          style={{ color: '#dc2626' }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
