import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminLoginPage() {
  const { isAuthenticated, login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      addToast('Welcome back to Softrate CMS', 'success');
      navigate('/admin');
    } catch (err) {
      const status = err.response?.status;
      const serverMsg = err.response?.data?.message;
      if (!err.response || status >= 500 || status === 404 || status === 405 || !serverMsg) {
        setError(
          err.message && !err.response
            ? err.message
            : 'Cannot connect to the backend API. Ensure your Express server & MongoDB are running and VITE_API_BASE_URL is set.'
        );
      } else {
        setError(serverMsg);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <span className="brand-mark">S</span>
          <div>
            <h1 style={{ fontSize: '1.25rem', margin: 0, fontFamily: 'var(--font-display)' }}>
              Editorial Admin Portal
            </h1>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Sign in with your administrator account
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              background: '#fee2e2',
              color: '#991b1b',
              padding: '10px 12px',
              borderRadius: 6,
              fontSize: '0.88rem',
              marginBottom: 16
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-email">Email Address</label>
            <input
              id="admin-email"
              type="email"
              required
              className="form-input"
              placeholder="admin@softrate.dev"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              required
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            <Lock size={16} /> {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border-light)', textAlign: 'center', fontSize: '0.84rem' }}>
          <Link to="/" style={{ color: 'var(--brand-primary)', fontWeight: 500 }}>
            ← Back to Public Tech Blog
          </Link>
        </div>
      </div>
    </div>
  );
}
