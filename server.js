const connectDB = require('./config/db'); // also loads .env
const app = require('./app');

const port = process.env.PORT || 5000;

async function start() {
  await connectDB();
  console.log('MongoDB connected');
  app.listen(port, (err) => {
    if (err) throw err;
    console.log(`Server listening on port ${port}`);
  });
}

start().catch((err) => {
  console.error(`Failed to start: ${err.message}`);
  process.exit(1);
});
