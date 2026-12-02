import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, Check, ChevronRight, Clock, Link2, Linkedin, Share2, Twitter } from 'lucide-react';
import { publicApi } from '../../services/blogService';
import { extractHeadingsAndInjectIds, formatDate, trackEvent } from '../../utils/helpers';
import ArticleCard from '../../components/blog/ArticleCard';
import SEOHead from '../../components/common/SEOHead';
import { useToast } from '../../context/ToastContext';

export default function BlogDetailPage() {
  const { slug } = useParams();
  const { addToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeHeadingId, setActiveHeadingId] = useState('');
  const [readProgress, setReadProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    window.scrollTo({ top: 0, behavior: 'instant' });

    publicApi
      .getPostBySlug(slug)
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch((err) => {
        if (mounted) setError(err.response?.data?.message || 'Article not found.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const { processedHtml, headings } = useMemo(() => {
    return extractHeadingsAndInjectIds(data?.post?.content || '');
  }, [data?.post?.content]);

  // Reading progress bar
  useEffect(() => {
    function onScroll() {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
      } else {
        setReadProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Active TOC section observer
  useEffect(() => {
    if (!headings.length) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target?.id) {
          setActiveHeadingId(visible.target.id);
        }
      },
      { rootMargin: '-90px 0px -65% 0px', threshold: 0.1 }
    );

    headings.forEach((h) => {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [headings]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '48px 24px' }}>
        <div className="skeleton" style={{ height: 42, width: '65%', marginBottom: 18 }} />
        <div className="skeleton" style={{ height: 22, width: '40%', marginBottom: 28 }} />
        <div className="skeleton" style={{ height: 420, marginBottom: 32 }} />
        <div className="skeleton" style={{ height: 260 }} />
      </div>
    );
  }

  if (error || !data?.post) {
    return (
      <div className="container" style={{ padding: '72px 24px' }}>
        <div className="empty-state">
          <h2>Article Not Found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>{error}</p>
          <Link to="/blog" className="btn btn-primary">
            Browse All Articles
          </Link>
        </div>
      </div>
    );
  }

  const { post, previousPost, nextPost, relatedPosts = [] } = data;
  const pageUrl = window.location.href;
  const accent = post.category?.accentColor || '#0067FF';
  const coverUrl = post.featuredImage?.url || '/covers/cover-software.svg';

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.seo?.metaTitle || post.title,
    description: post.seo?.metaDescription || post.excerpt,
    image: coverUrl.startsWith('http') ? coverUrl : `${window.location.origin}${coverUrl}`,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    author: {
      '@type': 'Person',
      name: post.author?.name || 'Softrate Engineering'
    },
    publisher: {
      '@type': 'Organization',
      name: 'Softrate Tech Blog'
    },
    mainEntityOfPage: pageUrl
  };

  function handleShare(platform) {
    trackEvent('article_share', { platform, slug: post.slug });
    const encodedUrl = encodeURIComponent(pageUrl);
    const encodedTitle = encodeURIComponent(post.title);
    const links = {
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`
    };
    window.open(links[platform], '_blank', 'noopener,noreferrer,width=640,height=480');
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied(true);
      addToast('Article link copied to clipboard', 'success');
      trackEvent('article_share', { platform: 'copy_link', slug: post.slug });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast('Unable to copy link', 'error');
    }
  }

  return (
    <>
      <SEOHead
        title={post.seo?.metaTitle || post.title}
        description={post.seo?.metaDescription || post.excerpt}
        url={pageUrl}
        image={post.seo?.ogImage || coverUrl}
        type="article"
        schemaData={articleSchema}
      />

      <div className="reading-progress-bar" style={{ width: `${readProgress}%` }} />

      <header className="detail-header">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <ChevronRight size={14} />
            <Link to="/blog">Blog</Link>
            {post.category && (
              <>
                <ChevronRight size={14} />
                <Link to={`/category/${post.category.slug}`}>{post.category.name}</Link>
              </>
            )}
          </nav>

          {post.category && (
            <Link
              to={`/category/${post.category.slug}`}
              className="category-badge"
              style={{ background: `${accent}15`, color: accent }}
            >
              {post.category.name}
            </Link>
          )}

          <h1 className="detail-title">{post.title}</h1>

          <div className="detail-meta-row">
            <div className="author-mini">
              {post.author?.avatarUrl && (
                <img src={post.author.avatarUrl} alt={post.author.name} className="author-avatar" />
              )}
              <div>
                <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{post.author?.name}</span>
                {post.author?.jobTitle && (
                  <span style={{ color: 'var(--text-muted)' }}> • {post.author.jobTitle}</span>
                )}
              </div>
            </div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Calendar size={15} /> {formatDate(post.publishedAt)}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Clock size={15} /> {post.readingTimeMinutes || 1} min read
            </span>
          </div>

          <figure className="detail-featured-media">
            <img src={coverUrl} alt={post.featuredImage?.alt || post.title} />
            {post.featuredImage?.caption && (
              <figcaption style={{ padding: '10px 16px', fontSize: '0.84rem', color: 'var(--text-muted)', background: '#fff' }}>
                {post.featuredImage.caption}
              </figcaption>
            )}
          </figure>
        </div>
      </header>

      <div className="container">
        <div className={`detail-layout ${headings.length === 0 ? 'no-toc' : ''}`}>
          {headings.length > 0 && (
            <aside className="toc-sidebar">
              <div className="toc-box">
                <h2 className="toc-heading">Table of Contents</h2>
                <ul className="toc-list">
                  {headings.map((h) => (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        className={`toc-link level-${h.level} ${activeHeadingId === h.id ? 'active' : ''}`}
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="toc-box share-box">
                <h2 className="toc-heading" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Share2 size={14} /> Share Article
                </h2>
                <div className="share-buttons">
                  <button type="button" className="share-btn" onClick={() => handleShare('linkedin')}>
                    <Linkedin size={14} /> LinkedIn
                  </button>
                  <button type="button" className="share-btn" onClick={() => handleShare('twitter')}>
                    <Twitter size={14} /> X
                  </button>
                  <button type="button" className="share-btn" onClick={() => handleShare('facebook')}>
                    Facebook
                  </button>
                  <button type="button" className="share-btn" onClick={handleCopyLink}>
                    {copied ? <Check size={14} color="#059669" /> : <Link2 size={14} />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </aside>
          )}

          <main>
            <div
              className="article-prose"
              dangerouslySetInnerHTML={{ __html: processedHtml }}
            />

            {post.tags?.length > 0 && (
              <div className="tags-row">
                {post.tags.map((tag) => (
                  <Link key={tag._id} to={`/blog?tag=${tag.slug}`} className="tag-chip">
                    #{tag.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Inline Share Bar when TOC absent or mobile */}
            <div style={{ marginTop: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                Found this helpful? Share with your network:
              </span>
              <div className="share-buttons">
                <button type="button" className="share-btn" onClick={() => handleShare('linkedin')}>
                  <Linkedin size={14} /> LinkedIn
                </button>
                <button type="button" className="share-btn" onClick={() => handleShare('twitter')}>
                  <Twitter size={14} /> X
                </button>
                <button type="button" className="share-btn" onClick={handleCopyLink}>
                  {copied ? <Check size={14} color="#059669" /> : <Link2 size={14} />}
                  {copied ? 'Copied' : 'Copy Link'}
                </button>
              </div>
            </div>

            {post.author && (
              <div className="author-bio-card">
                {post.author.avatarUrl && (
                  <img src={post.author.avatarUrl} alt={post.author.name} className="author-bio-avatar" />
                )}
                <div>
                  <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700, color: 'var(--brand-primary)' }}>
                    Written by
                  </div>
                  <h3 style={{ margin: '4px 0 2px', fontSize: '1.12rem' }}>{post.author.name}</h3>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                    {post.author.jobTitle}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                    {post.author.bio}
                  </p>
                </div>
              </div>
            )}

            {(previousPost || nextPost) && (
              <nav className="prev-next-grid" aria-label="Article navigation">
                {previousPost ? (
                  <Link to={`/blog/${previousPost.slug}`} className="prev-next-card">
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
                      <ArrowLeft size={14} /> Previous Article
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.35 }}>
                      {previousPost.title}
                    </div>
                  </Link>
                ) : (
                  <div />
                )}

                {nextPost ? (
                  <Link to={`/blog/${nextPost.slug}`} className="prev-next-card" style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5, marginBottom: 6 }}>
                      Next Article <ArrowRight size={14} />
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.35 }}>
                      {nextPost.title}
                    </div>
                  </Link>
                ) : (
                  <div />
                )}
              </nav>
            )}
          </main>
        </div>
      </div>

      {relatedPosts.length > 0 && (
        <section className="related-section">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">Related Articles</h2>
              <Link to="/blog" className="btn btn-outline btn-sm">
                Explore more <ArrowRight size={15} />
              </Link>
            </div>
            <div className="cards-grid-3">
              {relatedPosts.map((rel) => (
                <ArticleCard key={rel._id} post={rel} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
