import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container" style={{ padding: '80px 24px' }}>
      <div className="empty-state">
        <div className="section-eyebrow">404 Error</div>
        <h1 style={{ margin: '0 0 10px' }}>Page not found</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
          The page or article you requested could not be found.
        </p>
        <Link to="/" className="btn btn-primary">
          Return to Homepage
        </Link>
      </div>
    </div>
  );
}
