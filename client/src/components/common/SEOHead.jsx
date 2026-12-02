import { useEffect } from 'react';

function upsertMeta(selector, attrName, attrValue, content) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content || '');
}

export default function SEOHead({
  title,
  description,
  url,
  image,
  type = 'website',
  schemaData = null
}) {
  const siteName = import.meta.env.VITE_SITE_NAME || 'Softrate Tech Blog';
  const fullTitle = title ? `${title} | ${siteName}` : siteName;

  useEffect(() => {
    document.title = fullTitle;
    if (description) {
      upsertMeta('meta[name="description"]', 'name', 'description', description);
      upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
      upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    }
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', type);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    upsertMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');

    if (url) {
      upsertMeta('meta[property="og:url"]', 'property', 'og:url', url);
    }
    if (image) {
      const absImage = image.startsWith('http') ? image : `${window.location.origin}${image}`;
      upsertMeta('meta[property="og:image"]', 'property', 'og:image', absImage);
      upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', absImage);
    }

    let scriptEl = document.getElementById('ld-json-article');
    if (schemaData) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.type = 'application/ld+json';
        scriptEl.id = 'ld-json-article';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(schemaData);
    } else if (scriptEl) {
      scriptEl.remove();
    }
  }, [fullTitle, description, url, image, type, schemaData]);

  return null;
}
