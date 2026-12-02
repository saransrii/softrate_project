const sanitizeHtml = require('sanitize-html');
const slugifyLib = require('slugify');

function toSlug(value) {
  return slugifyLib(String(value || ''), {
    lower: true,
    strict: true,
    trim: true
  });
}

function sanitizeArticleHtml(dirtyHtml) {
  return sanitizeHtml(String(dirtyHtml || ''), {
    allowedTags: [
      'h2', 'h3', 'h4', 'p', 'br', 'hr',
      'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
      'strong', 'em', 'u', 's', 'a', 'img',
      'table', 'thead', 'tbody', 'tr', 'th', 'td'
    ],
    allowedAttributes: {
      a: ['href', 'name', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height'],
      code: ['class'],
      pre: ['class'],
      h2: ['id'],
      h3: ['id'],
      h4: ['id']
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      img: ['http', 'https', 'data']
    },
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          rel: attribs.target === '_blank' ? 'noopener noreferrer' : attribs.rel
        }
      })
    }
  });
}

function stripHtmlTags(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function computeReadingTime(html) {
  const text = stripHtmlTags(html);
  if (!text) return 1;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

module.exports = {
  toSlug,
  sanitizeArticleHtml,
  stripHtmlTags,
  computeReadingTime
};
