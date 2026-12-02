import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { formatDate } from '../../utils/helpers';

export default function ArticleCard({ post }) {
  const coverUrl = post.featuredImage?.url || '/covers/cover-software.svg';
  const accent = post.category?.accentColor || '#0067FF';

  return (
    <article className="article-card">
      <Link to={`/blog/${post.slug}`} className="thumb-wrap">
        <img
          src={coverUrl}
          alt={post.featuredImage?.alt || post.title}
          loading="lazy"
        />
      </Link>
      <div className="article-card-body">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {post.category && (
            <Link
              to={`/category/${post.category.slug}`}
              className="category-badge"
              style={{ background: `${accent}15`, color: accent }}
            >
              {post.category.name}
            </Link>
          )}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            <Clock size={13} /> {post.readingTimeMinutes || 1} min read
          </span>
        </div>

        <Link to={`/blog/${post.slug}`}>
          <h3 className="article-card-title">{post.title}</h3>
        </Link>

        <p className="article-card-excerpt">{post.excerpt}</p>

        <div className="article-meta">
          <div className="author-mini">
            {post.author?.avatarUrl && (
              <img
                src={post.author.avatarUrl}
                alt={post.author.name}
                className="author-avatar"
              />
            )}
            <span>{post.author?.name || 'Editorial Team'}</span>
          </div>
          <span>{formatDate(post.publishedAt)}</span>
        </div>
      </div>
    </article>
  );
}
