import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, ImagePlus, Save, Send } from 'lucide-react';
import { adminApi } from '../../services/blogService';
import { slugifyText } from '../../utils/helpers';
import { useToast } from '../../context/ToastContext';

function toLocalDatetimeInput(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export default function PostEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();
  const contentRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [tags, setTags] = useState([]);
  const [newTagName, setNewTagName] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '<h2>Overview</h2>\n<p>Write your article introduction here...</p>',
    category: '',
    author: '',
    tags: [],
    status: 'draft',
    scheduledAt: '',
    isFeatured: false,
    featuredOrder: 0,
    featuredImage: { url: '', alt: '', caption: '' },
    seo: { metaTitle: '', metaDescription: '', ogImage: '' }
  });

  useEffect(() => {
    async function loadDeps() {
      try {
        const [catRes, authRes, tagRes] = await Promise.all([
          adminApi.listCategories(),
          adminApi.listAuthors(),
          adminApi.listTags()
        ]);
        const catItems = catRes.items || [];
        const authItems = authRes.items || [];
        setCategories(catItems);
        setAuthors(authItems);
        setTags(tagRes.items || []);

        if (isEditing) {
          const postRes = await adminApi.getPost(id);
          const p = postRes.post;
          setSlugTouched(true);
          setForm({
            title: p.title || '',
            slug: p.slug || '',
            excerpt: p.excerpt || '',
            content: p.content || '',
            category: p.category?._id || p.category || '',
            author: p.author?._id || p.author || '',
            tags: (p.tags || []).map((t) => t._id || t),
            status: p.status || 'draft',
            scheduledAt: toLocalDatetimeInput(p.scheduledAt),
            isFeatured: Boolean(p.isFeatured),
            featuredOrder: p.featuredOrder || 0,
            featuredImage: p.featuredImage || { url: '', alt: '', caption: '' },
            seo: p.seo || { metaTitle: '', metaDescription: '', ogImage: '' }
          });
        } else {
          setForm((prev) => ({
            ...prev,
            category: catItems[0]?._id || '',
            author: authItems[0]?._id || ''
          }));
        }
      } catch {
        addToast('Failed to load editor data', 'error');
      }
    }
    loadDeps();
  }, [id, isEditing, addToast]);

  function handleTitleChange(val) {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: slugTouched ? prev.slug : slugifyText(val)
    }));
  }

  function insertSnippet(before, after = '') {
    const el = contentRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = form.content.slice(start, end) || 'Text here';
    const next = form.content.slice(0, start) + before + selected + after + form.content.slice(end);
    setForm((prev) => ({ ...prev, content: next }));
  }

  async function handleFeaturedUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await adminApi.uploadMedia(file, form.title || file.name);
      setForm((prev) => ({
        ...prev,
        featuredImage: { ...prev.featuredImage, url: res.media.url, alt: prev.featuredImage.alt || prev.title }
      }));
      addToast('Featured image uploaded', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Image upload failed', 'error');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleInlineImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await adminApi.uploadMedia(file, file.name);
      insertSnippet(`\n<img src="${res.media.url}" alt="${file.name}" />\n`);
      addToast('Image inserted into article body', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleQuickAddTag() {
    if (!newTagName.trim()) return;
    try {
      const res = await adminApi.createTag({ name: newTagName.trim() });
      setTags((prev) => [...prev, res.tag]);
      setForm((prev) => ({ ...prev, tags: [...prev.tags, res.tag._id] }));
      setNewTagName('');
      addToast('Tag added', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not create tag', 'error');
    }
  }

  function toggleTag(tagId) {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tagId)
        ? prev.tags.filter((t) => t !== tagId)
        : [...prev.tags, tagId]
    }));
  }

  async function saveWithStatus(overrideStatus = null) {
    const targetStatus = overrideStatus || form.status;
    if (targetStatus === 'scheduled' && !form.scheduledAt) {
      addToast('Please pick a future date & time for scheduled publishing.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        status: targetStatus,
        scheduledAt: targetStatus === 'scheduled' ? new Date(form.scheduledAt).toISOString() : null
      };

      if (isEditing) {
        await adminApi.updatePost(id, payload);
        addToast('Article updated successfully', 'success');
      } else {
        await adminApi.createPost(payload);
        addToast('Article created successfully', 'success');
      }
      navigate('/admin');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save article', 'error');
    } finally {
      setSaving(false);
    }
  }

  const seoTitlePreview = form.seo.metaTitle || form.title || 'Article Title Preview';
  const seoDescPreview = form.seo.metaDescription || form.excerpt || 'Your meta description preview appears here in Google search results.';

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/admin" className="btn btn-outline btn-sm">
            <ArrowLeft size={15} /> Back
          </Link>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
            {isEditing ? 'Edit Article' : 'Create New Article'}
          </h1>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setPreviewMode((p) => !p)}
          >
            <Eye size={15} /> {previewMode ? 'Back to Editor' : 'Preview Content'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={saving}
            onClick={() => saveWithStatus('draft')}
          >
            <Save size={15} /> Save Draft
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={saving}
            onClick={() => saveWithStatus()}
          >
            <Send size={15} /> {form.status === 'scheduled' ? 'Schedule Post' : 'Save & Publish'}
          </button>
        </div>
      </div>

      <div className="editor-layout">
        {/* Left Main Content Pane */}
        <div className="panel-card">
          <div className="form-group">
            <label className="form-label" htmlFor="post-title">Article Headline *</label>
            <input
              id="post-title"
              type="text"
              className="form-input"
              placeholder="e.g., Building Multi-Region Microservices with Node.js"
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="post-slug">SEO URL Slug</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>/blog/</span>
              <input
                id="post-slug"
                type="text"
                className="form-input"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((prev) => ({ ...prev, slug: slugifyText(e.target.value) }));
                }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="post-excerpt">
              <span>Short Excerpt / Summary *</span>
              <span>{form.excerpt.length}/300</span>
            </label>
            <textarea
              id="post-excerpt"
              rows={3}
              maxLength={300}
              className="form-textarea"
              placeholder="Brief summary displayed on article cards and listing pages..."
              value={form.excerpt}
              onChange={(e) => setForm((prev) => ({ ...prev, excerpt: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Article Body (HTML Supported) *</label>
            {previewMode ? (
              <div
                className="article-prose"
                style={{
                  border: '1px solid var(--border-light)',
                  borderRadius: 6,
                  padding: 20,
                  minHeight: 360,
                  background: '#fff'
                }}
                dangerouslySetInnerHTML={{ __html: form.content }}
              />
            ) : (
              <>
                <div className="rte-toolbar">
                  <button type="button" className="rte-btn" onClick={() => insertSnippet('<h2>', '</h2>')}>H2</button>
                  <button type="button" className="rte-btn" onClick={() => insertSnippet('<h3>', '</h3>')}>H3</button>
                  <button type="button" className="rte-btn" onClick={() => insertSnippet('<p>', '</p>')}>Paragraph</button>
                  <button type="button" className="rte-btn" onClick={() => insertSnippet('<strong>', '</strong>')}>Bold</button>
                  <button type="button" className="rte-btn" onClick={() => insertSnippet('<em>', '</em>')}>Italic</button>
                  <button type="button" className="rte-btn" onClick={() => insertSnippet('<ul>\n  <li>', '</li>\n</ul>')}>List</button>
                  <button type="button" className="rte-btn" onClick={() => insertSnippet('<blockquote>', '</blockquote>')}>Quote</button>
                  <button type="button" className="rte-btn" onClick={() => insertSnippet('<pre><code>', '</code></pre>')}>Code</button>
                  <button type="button" className="rte-btn" onClick={() => insertSnippet('<a href="https://" target="_blank">', '</a>')}>Link</button>
                  <label className="rte-btn" style={{ cursor: 'pointer' }}>
                    + Inline Image
                    <input type="file" accept="image/*" hidden onChange={handleInlineImageUpload} />
                  </label>
                </div>
                <textarea
                  ref={contentRef}
                  rows={18}
                  className="form-textarea"
                  style={{ borderRadius: '0 0 6px 6px', fontFamily: 'monospace', fontSize: '0.88rem' }}
                  value={form.content}
                  onChange={(e) => setForm((prev) => ({ ...prev, content: e.target.value }))}
                />
              </>
            )}
          </div>
        </div>

        {/* Right Inspector Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="panel-card">
            <h3 style={{ margin: '0 0 14px', fontSize: '1rem' }}>Publishing &amp; Visibility</h3>

            <div className="form-group">
              <label className="form-label" htmlFor="post-status">Status</label>
              <select
                id="post-status"
                className="form-select"
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled (Future)</option>
              </select>
            </div>

            {form.status === 'scheduled' && (
              <div className="form-group">
                <label className="form-label" htmlFor="post-schedule">Schedule Publish Date &amp; Time</label>
                <input
                  id="post-schedule"
                  type="datetime-local"
                  className="form-input"
                  value={form.scheduledAt}
                  onChange={(e) => setForm((prev) => ({ ...prev, scheduledAt: e.target.value }))}
                />
              </div>
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem', fontWeight: 500, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))}
              />
              Feature this article on Homepage
            </label>
          </div>

          <div className="panel-card">
            <h3 style={{ margin: '0 0 14px', fontSize: '1rem' }}>Category, Author &amp; Tags</h3>

            <div className="form-group">
              <label className="form-label" htmlFor="post-category">Category *</label>
              <select
                id="post-category"
                className="form-select"
                value={form.category}
                onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="post-author">Author *</label>
              <select
                id="post-author"
                className="form-select"
                value={form.author}
                onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
              >
                {authors.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <span className="form-label">Tags</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {tags.map((t) => {
                  const active = form.tags.includes(t._id);
                  return (
                    <button
                      key={t._id}
                      type="button"
                      className={`category-pill ${active ? 'active' : ''}`}
                      style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                      onClick={() => toggleTag(t._id)}
                    >
                      #{t.name}
                    </button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="New tag..."
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={handleQuickAddTag}>
                  Add
                </button>
              </div>
            </div>
          </div>

          <div className="panel-card">
            <h3 style={{ margin: '0 0 14px', fontSize: '1rem' }}>Featured Image</h3>

            {form.featuredImage.url && (
              <img
                src={form.featuredImage.url}
                alt="Preview"
                style={{ width: '100%', aspectRatio: '16/9', objectFit: 'cover', borderRadius: 6, marginBottom: 12 }}
              />
            )}

            <div className="form-group">
              <label className="btn btn-outline btn-sm" style={{ width: '100%', cursor: 'pointer' }}>
                <ImagePlus size={16} /> {uploadingImage ? 'Uploading...' : 'Upload Image File'}
                <input type="file" accept="image/*" hidden onChange={handleFeaturedUpload} />
              </label>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="img-url">Or Image URL</label>
              <input
                id="img-url"
                type="text"
                className="form-input"
                placeholder="/covers/cover-software.svg"
                value={form.featuredImage.url}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    featuredImage: { ...prev.featuredImage, url: e.target.value }
                  }))
                }
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="img-alt">Alt Text (SEO Accessibility)</label>
              <input
                id="img-alt"
                type="text"
                className="form-input"
                value={form.featuredImage.alt}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    featuredImage: { ...prev.featuredImage, alt: e.target.value }
                  }))
                }
              />
            </div>
          </div>

          <div className="panel-card">
            <h3 style={{ margin: '0 0 14px', fontSize: '1rem' }}>SEO Metadata</h3>

            <div className="form-group">
              <label className="form-label" htmlFor="seo-title">
                <span>SEO Title</span>
                <span>{form.seo.metaTitle.length}/60</span>
              </label>
              <input
                id="seo-title"
                type="text"
                className="form-input"
                value={form.seo.metaTitle}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, seo: { ...prev.seo, metaTitle: e.target.value } }))
                }
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="seo-desc">
                <span>Meta Description</span>
                <span>{form.seo.metaDescription.length}/155</span>
              </label>
              <textarea
                id="seo-desc"
                rows={3}
                className="form-textarea"
                value={form.seo.metaDescription}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, seo: { ...prev.seo, metaDescription: e.target.value } }))
                }
              />
            </div>

            <div className="serp-preview">
              <div className="serp-url">https://blog.softrate.dev/blog/{form.slug || 'article-slug'}</div>
              <div className="serp-title">{seoTitlePreview}</div>
              <div className="serp-desc">{seoDescPreview}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
