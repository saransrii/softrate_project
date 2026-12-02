export function formatDate(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function slugifyText(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function extractHeadingsAndInjectIds(htmlContent) {
  if (!htmlContent) return { processedHtml: '', headings: [] };

  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, 'text/html');
  const headingNodes = doc.querySelectorAll('h2, h3');
  const headings = [];
  const usedIds = new Map();

  headingNodes.forEach((node) => {
    const text = (node.textContent || '').trim();
    if (!text) return;
    let baseId = slugifyText(text) || 'section';
    const count = usedIds.get(baseId) || 0;
    usedIds.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
    node.setAttribute('id', id);
    headings.push({
      id,
      text,
      level: node.tagName === 'H2' ? 2 : 3
    });
  });

  return {
    processedHtml: doc.body.innerHTML,
    headings
  };
}

let gaInitialized = false;

export function initAnalytics() {
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  if (!measurementId || gaInitialized || typeof window === 'undefined') return;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, { send_page_view: false });
  gaInitialized = true;
}

export function trackPageView(path, title) {
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  if (!measurementId || typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', 'page_view', {
    page_path: path,
    page_title: title || document.title
  });
}

export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', eventName, params);
}
