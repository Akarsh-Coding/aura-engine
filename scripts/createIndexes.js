// Creates the Product indexes on the database in .env, then lists them.
// Run: node scripts/createIndexes.js
const path = require('path');
const mongoose = require('mongoose');

try {
  // A MONGO_URI already set in the terminal takes priority over the file.
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

// This script builds the indexes itself, so errors are reported here.
mongoose.set('autoIndex', false);
const Product = require('../models/Product');

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes('USER:PASSWORD@CLUSTER')) {
    throw new Error('Set MONGO_URI in the .env file to your connection string.');
  }

  await mongoose.connect(uri);
  console.log(`Connected to database "${mongoose.connection.name}"`);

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
