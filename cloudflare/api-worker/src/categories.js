/**
 * Listing categories that were folded into another one: old slug -> slug that
 * stays. Used by the API (old slugs keep working for agents), the site and
 * scripts/merge-categories.mjs. A new pair also needs its redirects in
 * public/_redirects.
 */
export const MERGED_CATEGORIES = {
  'restoran-bakso': 'bakso',
  // "cafe surabaya" is searched about 46 times as often as "kafe surabaya".
  kafe: 'cafe',
  'restoran-seafood': 'seafood',
  'restoran-nasi-goreng': 'nasi-goreng',
  'restoran-hidangan-ayam': 'restoran-masakan-ayam',
  'restoran-hidangan-penutup': 'kedai-hidangan-penutup',
  'restoran-sup': 'kedai-sup',
};

export const currentCategorySlug = (slug) =>
  Object.hasOwn(MERGED_CATEGORIES, slug) ? MERGED_CATEGORIES[slug] : slug;
