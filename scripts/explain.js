// Prints explain("executionStats") results for the API's queries. Read-only.
// Run: node scripts/explain.js
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const buildInventoryQuery = require('../utils/buildInventoryQuery');

// Explaining must not create or change indexes.
mongoose.set('autoIndex', false);
const Product = require('../models/Product');

// The same filter, sort, skip and limit that GET /api/inventory uses.
function apiQuery(params) {
  const { filter, sort, skip, limit } = buildInventoryQuery({
    page: 1,
    limit: 50,
    sort: 'productName',
    ...params,
  });
  return () => Product.find(filter).sort(sort).skip(skip).limit(limit);
}

// hint({ $natural: 1 }) forces a full collection scan, which shows the cost
// without an index. It is not allowed with a $text search.
const noIndex = (query) => () => query().hint({ $natural: 1 });

// The last SKU the seeder inserts, so a full scan cannot stop early.
const bySku = () => Product.findOne({ sku: 'AUR-GRDN-003000' });
const categoryOnly = apiQuery({ category: 'electronics' });
const priceSort = apiQuery({ sort: '-price' });

const cases = [
  ['search + category + sort', apiQuery({ search: 'speaker', category: 'electronics', sort: '-price' })],
  ['category only', categoryOnly],
  ['category only, no index', noIndex(categoryOnly)],
  ['lookup by sku', bySku],
  ['lookup by sku, no index', noIndex(bySku)],
  ['sort by price', priceSort],
  ['sort by price, no index', noIndex(priceSort)],
  ['deep page (page=1000)', apiQuery({ page: 1000 })],
  ['broad search (pro)', apiQuery({ search: 'pro' })],
];

// Lists the plan's stages from the last one applied back to the first.
function stagesOf(node) {
  if (!node) return [];
  const name = node.indexName ? `${node.stage}(${node.indexName})` : node.stage;
  const children = node.inputStages ?? [node.inputStage];
  return [name, ...children.flatMap(stagesOf)].filter(Boolean);
}

async function main() {
  await connectDB();
  for (const [label, query] of cases) {
    const result = await query().explain('executionStats');
    const stats = result.executionStats;
    const plan = result.queryPlanner.winningPlan;
    console.log(`\n${label}`);
    console.log(`  plan: ${stagesOf(plan.queryPlan ?? plan).join(' < ')}`);
    console.log(
      `  returned ${stats.nReturned}, keys ${stats.totalKeysExamined}, ` +
        `docs ${stats.totalDocsExamined}, ${stats.executionTimeMillis} ms`,
    );
  }
}

main()
  .catch((err) => {
    console.error(`Failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
