// Turns validated query params into the arguments for Product.find().

// In $text, "quotes" and a leading "-" (exclude this word) are operators, so
// both are removed from what the user typed. Each word is then quoted, which
// makes MongoDB require all of them instead of any one.
function toTextSearch(search) {
  return search
    .split(/\s+/)
    .map((word) => word.replace(/["\\]/g, '').replace(/^-+/, ''))
    .filter(Boolean)
    .map((word) => `"${word}"`)
    .join(' ');
}

function buildFilter({ search, category }) {
  const filter = {};
  // A search made only of stripped characters becomes "", which matches nothing.
  if (search) filter.$text = { $search: toTextSearch(search) };
  if (category) filter.category = category.toLowerCase();
  return filter;
}

// _id breaks ties so that pages never repeat or skip records. It uses the same
// direction as the main field, so one index serves both ascending and descending.
function buildSort(sort) {
  const direction = sort.startsWith('-') ? -1 : 1;
  const field = sort.replace(/^-/, '');
  return { [field]: direction, _id: direction };
}

function buildInventoryQuery({ page, limit, search, category, sort }) {
  return {
    filter: buildFilter({ search, category }),
    sort: buildSort(sort),
    // Capped so an absurdly large page number stays a valid MongoDB skip.
    skip: Math.min((page - 1) * limit, Number.MAX_SAFE_INTEGER),
    limit,
  };
}

module.exports = buildInventoryQuery;
