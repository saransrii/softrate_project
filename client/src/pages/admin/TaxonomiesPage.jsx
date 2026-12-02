import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminApi } from '../../services/blogService';
import { useToast } from '../../context/ToastContext';

export function CategoriesAdminPage() {
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', accentColor: '#0067FF', displayOrder: 0 });

  const load = useCallback(async () => {
    const res = await adminApi.listCategories();
    setItems(res.items || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingId) {
        await adminApi.updateCategory(editingId, form);
        addToast('Category updated', 'success');
      } else {
        await adminApi.createCategory(form);
        addToast('Category created', 'success');
      }
      setEditingId(null);
      setForm({ name: '', description: '', accentColor: '#0067FF', displayOrder: 0 });
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Save failed', 'error');
    }
  }

  async function handleDelete(id) {
    try {
      await adminApi.deleteCategory(id);
      addToast('Category deleted', 'success');
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  }

  return (
    <div>
      <h1 style={{ margin: '0 0 20px', fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
        Manage Categories
      </h1>

      <div className="editor-layout" style={{ gridTemplateColumns: '340px 1fr' }}>
        <form className="panel-card" onSubmit={handleSubmit}>
          <h3 style={{ margin: '0 0 14px' }}>{editingId ? 'Edit Category' : 'Add Category'}</h3>
          <div className="form-group">
            <label className="form-label">Name *</label>
            <input
              type="text"
              required
              className="form-input"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Accent Color</label>
            <input
              type="color"
              value={form.accentColor}
              onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary btn-sm">
              {editingId ? 'Update' : 'Create'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setEditingId(null);
                  setForm({ name: '', description: '', accentColor: '#0067FF', displayOrder: 0 });
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="panel-card data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th>Posts</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((cat) => (
                <tr key={cat._id}>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                      <span className="cat-dot" style={{ background: cat.accentColor }} />
                      {cat.name}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>{cat.slug}</td>
                  <td>{cat.postCount || 0}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditingId(cat._id);
                          setForm({
                            name: cat.name,
                            description: cat.description || '',
                            accentColor: cat.accentColor || '#0067FF',
                            displayOrder: cat.displayOrder || 0
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button type="button" className="icon-btn" onClick={() => handleDelete(cat._id)}>
                        <Trash2 size={15} color="#dc2626" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TagsAdminPage() {
  const { addToast } = useToast();
  const [tags, setTags] = useState([]);
  const [name, setName] = useState('');

  const load = useCallback(async () => {
    const res = await adminApi.listTags();
    setTags(res.items || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await adminApi.createTag({ name: name.trim() });
      setName('');
      addToast('Tag created', 'success');
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add tag', 'error');
    }
  }

  async function handleDelete(id) {
    await adminApi.deleteTag(id);
    addToast('Tag deleted', 'success');
    load();
  }

  return (
    <div>
      <h1 style={{ margin: '0 0 20px', fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
        Manage Tags
      </h1>
      <div className="panel-card" style={{ maxWidth: 680 }}>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <input
            type="text"
            className="form-input"
            placeholder="Tag name (e.g., Docker, GraphQL, GenAI)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">Add Tag</button>
        </form>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {tags.map((t) => (
            <div
              key={t._id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                borderRadius: 999,
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-light)'
              }}
            >
              <span>#{t.name}</span>
              <button
                type="button"
                onClick={() => handleDelete(t._id)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#dc2626', fontWeight: 700 }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AuthorsAdminPage() {
  const { addToast } = useToast();
  const [authors, setAuthors] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    jobTitle: '',
    bio: '',
    avatarUrl: '/covers/avatar-aravind.svg'
  });

  const load = useCallback(async () => {
    const res = await adminApi.listAuthors();
    setAuthors(res.items || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingId) {
        await adminApi.updateAuthor(editingId, form);
        addToast('Author updated', 'success');
      } else {
        await adminApi.createAuthor(form);
        addToast('Author added', 'success');
      }
      setEditingId(null);
      setForm({ name: '', jobTitle: '', bio: '', avatarUrl: '/covers/avatar-aravind.svg' });
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save author', 'error');
    }
  }

  async function handleDelete(id) {
    try {
      await adminApi.deleteAuthor(id);
      addToast('Author deleted', 'success');
      load();
    } catch (err) {
      addToast(err.response?.data?.message || 'Cannot delete author', 'error');
    }
  }

  return (
    <div>
      <h1 style={{ margin: '0 0 20px', fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
        Manage Authors
      </h1>
      <div className="editor-layout" style={{ gridTemplateColumns: '340px 1fr' }}>
        <form className="panel-card" onSubmit={handleSubmit}>
          <h3 style={{ margin: '0 0 14px' }}>{editingId ? 'Edit Author' : 'Add Author'}</h3>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              required
              className="form-input"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Job Title</label>
            <input
              type="text"
              className="form-input"
              value={form.jobTitle}
              onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Bio</label>
            <textarea
              rows={3}
              className="form-textarea"
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Avatar URL</label>
            <input
              type="text"
              className="form-input"
              value={form.avatarUrl}
              onChange={(e) => setForm((p) => ({ ...p, avatarUrl: e.target.value }))}
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary btn-sm">
              {editingId ? 'Update' : 'Create'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setEditingId(null);
                  setForm({ name: '', jobTitle: '', bio: '', avatarUrl: '/covers/avatar-aravind.svg' });
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="panel-card data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Author</th>
                <th>Role</th>
                <th>Posts</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {authors.map((a) => (
                <tr key={a._id}>
                  <td>
                    <div className="author-mini">
                      {a.avatarUrl && <img src={a.avatarUrl} alt={a.name} className="author-avatar" />}
                      <strong>{a.name}</strong>
                    </div>
                  </td>
                  <td>{a.jobTitle}</td>
                  <td>{a.postCount || 0}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditingId(a._id);
                          setForm({
                            name: a.name,
                            jobTitle: a.jobTitle || '',
                            bio: a.bio || '',
                            avatarUrl: a.avatarUrl || ''
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button type="button" className="icon-btn" onClick={() => handleDelete(a._id)}>
                        <Trash2 size={15} color="#dc2626" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
