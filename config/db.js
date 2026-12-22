// Loads .env and connects Mongoose. Shared by the scripts (and later the server).
const path = require('path');
const mongoose = require('mongoose');

try {
  // A MONGO_URI already set in the terminal takes priority over the file.
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri || uri.includes('USER:PASSWORD@CLUSTER')) {
    throw new Error('Set MONGO_URI in the .env file to your connection string.');
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}

module.exports = connectDB;
