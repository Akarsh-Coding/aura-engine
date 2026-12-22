// Creates the Product indexes on the database in .env, then lists them.
// Run: node scripts/createIndexes.js
const mongoose = require('mongoose');
const connectDB = require('../config/db');

// This script builds the indexes itself, so errors are reported here.
mongoose.set('autoIndex', false);
const Product = require('../models/Product');

async function main() {
  const connection = await connectDB();
  console.log(`Connected to database "${connection.name}"`);

  await Product.createIndexes();

  const indexes = await Product.listIndexes();
  console.log(`${indexes.length} indexes on the products collection:`);
  for (const index of indexes) console.log(`  ${index.name}`);
}

main()
  .catch((err) => {
    console.error(`Failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
