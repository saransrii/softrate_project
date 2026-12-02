const { toSlug } = require('../utils/content');

async function generateUniqueSlug(Model, rawValue, excludeId = null) {
  const baseSlug = toSlug(rawValue) || `item-${Date.now()}`;
  let candidate = baseSlug;
  let counter = 2;

  // Loop until no other record uses this slug
  while (true) {
    const query = { slug: candidate };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }
    const existing = await Model.exists(query);
    if (!existing) {
      return candidate;
    }
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}

module.exports = { generateUniqueSlug };
