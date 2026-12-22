// Seeds exactly 50,000 products into the database in .env.
// Run:                    node scripts/seed.js
// Replace existing data:  node scripts/seed.js --yes
const mongoose = require('mongoose');
const { faker } = require('@faker-js/faker');
const connectDB = require('../config/db');
const catalog = require('./catalog');

// Indexes are synced once at the end instead.
mongoose.set('autoIndex', false);
const Product = require('../models/Product');

const TOTAL = 50000;
const BATCH_SIZE = 1000;
const SERIES = ['Classic', 'Pro', 'Lite', 'Max', 'Plus', 'Elite', 'Essential', 'Compact', 'Premium', 'Eco'];

// About 1% out of stock, 15% at or below reorderLevel (including that 1%),
// and the other 85% above it, up to 1000.
function pickStock(reorderLevel) {
  const roll = faker.number.float();
  if (roll < 0.01) return 0;
  if (roll < 0.15) return faker.number.int({ min: 1, max: reorderLevel });
  return faker.number.int({ min: reorderLevel + 1, max: 1000 });
}

// Works in whole cents so that cost always lands within 40-85% of price.
function pickPriceAndCost(min, max) {
  const priceCents = faker.number.int({ min: Math.round(min * 100), max: Math.round(max * 100) });
  const costCents = faker.number.int({
    min: Math.ceil(priceCents * 0.4),
    max: Math.floor(priceCents * 0.85),
  });
  return { price: priceCents / 100, cost: costCents / 100 };
}

function buildProduct({ category, code, brands, items }, number) {
  // Cycling through the items gives each product type an equal share.
  const [type, minPrice, maxPrice] = items[(number - 1) % items.length];
  const brand = faker.helpers.arrayElement(brands);
  const series = faker.helpers.arrayElement(SERIES);
  const model = faker.number.int({ min: 100, max: 999 });
  const reorderLevel = faker.number.int({ min: 10, max: 100 });

  return {
    productName: `${brand} ${type} ${series} ${model}`,
    sku: `AUR-${code}-${String(number).padStart(6, '0')}`,
    category,
    ...pickPriceAndCost(minPrice, maxPrice),
    stockQuantity: pickStock(reorderLevel),
    reorderLevel,
    lastUpdated: faker.date.recent({ days: 90 }),
  };
}

function generateProducts() {
  faker.seed(2026); // same data on every run (dates stay relative to today)
  return catalog.flatMap((group) =>
    Array.from({ length: group.count }, (_, i) => buildProduct(group, i + 1)),
  );
}

async function clearExisting(confirmed) {
  const existing = await Product.countDocuments();
  console.log(`Existing products: ${existing}`);
  if (existing === 0) return;

  if (!confirmed) {
    throw new Error('Nothing was changed. Re-run with --yes to delete these products and reseed.');
  }
  const { deletedCount } = await Product.deleteMany({});
  console.log(`Deleted ${deletedCount} products`);
}

async function insertInBatches(products) {
  for (let start = 0; start < products.length; start += BATCH_SIZE) {
    const batch = products.slice(start, start + BATCH_SIZE);
    // Without throwOnValidationError, ordered:false skips invalid rows silently.
    await Product.insertMany(batch, { ordered: false, throwOnValidationError: true });
    console.log(`Inserted ${start + batch.length}/${products.length}`);
  }
}

async function main() {
  const startedAt = Date.now();
  const connection = await connectDB();
  // host and name come from the driver and never contain the credentials.
  console.log(`Database host: ${connection.host}`);
  console.log(`Database name: ${connection.name}`);

  await clearExisting(process.argv.includes('--yes'));
  await insertInBatches(generateProducts());

  // Also drops any index on this collection that the schema does not declare.
  await Product.syncIndexes();
  const indexes = await Product.listIndexes();
  console.log(`${indexes.length} indexes: ${indexes.map((index) => index.name).join(', ')}`);

  const count = await Product.countDocuments();
  if (count !== TOTAL) throw new Error(`Expected ${TOTAL} products, found ${count}.`);
  console.log(`Verified ${count} products in ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error(`Failed: ${err.message}`);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = { generateProducts };
