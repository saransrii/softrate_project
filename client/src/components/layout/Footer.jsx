import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Github, Globe, Linkedin, Twitter } from 'lucide-react';
import { publicApi } from '../../services/blogService';

export default function Footer() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    publicApi
      .getCategories()
      .then((res) => setCategories(res.items || []))
      .catch(() => {});
  }, []);

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand-logo" style={{ color: '#fff', marginBottom: 12 }}>
              <span className="brand-mark">S</span>
              <span>Softrate Tech Blog</span>
            </Link>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.65, color: '#94a3b8', margin: '10px 0 0' }}>
              Deep technical insights on software architecture, applied AI/ML, cloud engineering, cybersecurity, and digital product innovation.
            </p>
            <div className="social-row">
              <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="social-icon-link" aria-label="LinkedIn">
                <Linkedin size={17} />
              </a>
              <a href="https://x.com" target="_blank" rel="noreferrer" className="social-icon-link" aria-label="X Twitter">
                <Twitter size={17} />
              </a>
              <a href="https://github.com" target="_blank" rel="noreferrer" className="social-icon-link" aria-label="GitHub">
                <Github size={17} />
              </a>
              <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="social-icon-link" aria-label="XML Sitemap">
                <Globe size={17} />
              </a>
            </div>
          </div>

          <div>
            <h4 className="footer-heading">Categories</h4>
            <ul className="footer-links">
              {categories.slice(0, 4).map((cat) => (
                <li key={cat._id}>
                  <Link to={`/category/${cat.slug}`}>{cat.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">More Topics</h4>
            <ul className="footer-links">
              {categories.slice(4).map((cat) => (
                <li key={cat._id}>
                  <Link to={`/category/${cat.slug}`}>{cat.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Resources</h4>
            <ul className="footer-links">
              <li>
                <Link to="/blog">All Articles</Link>
              </li>
              <li>
                <Link to="/blog?sort=trending">Trending Posts</Link>
              </li>
              <li>
                <Link to="/admin/login">Editorial Admin</Link>
              </li>
              <li>
                <a href="/sitemap.xml" target="_blank" rel="noreferrer">
                  XML Sitemap
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Softrate Technologies. All rights reserved.</span>
          <span>Built with the MERN Stack • Corporate Editorial Platform</span>
        </div>
      </div>
    </footer>
  );
}
