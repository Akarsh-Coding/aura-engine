// Times the three demo requests: one warm-up, then five measured runs each.
// Run: node scripts/benchmark.js [base URL, default http://localhost:5000]
const baseUrl = (process.argv[2] ?? 'http://localhost:5000').replace(/\/$/, '');
const RUNS = 5;
const PATHS = [
  '/api/inventory?search=laptop&limit=5',
  '/api/inventory?page=1&limit=50',
  '/api/analytics',
];

// Time from sending the request until the whole body has arrived.
async function timeRequest(path) {
  const startedAt = performance.now();
  const response = await fetch(baseUrl + path);
  await response.arrayBuffer();
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return Math.round(performance.now() - startedAt);
}

async function main() {
  console.log(`Server: ${baseUrl} (milliseconds)\n`);
  console.log('| Request | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Median |');
  console.log('|---|---|---|---|---|---|---|');
  for (const path of PATHS) {
    await timeRequest(path); // warm-up, not recorded
    const times = [];
    for (let run = 0; run < RUNS; run += 1) times.push(await timeRequest(path));
    const median = [...times].sort((a, b) => a - b)[Math.floor(RUNS / 2)];
    console.log(`| \`${path}\` | ${times.join(' | ')} | ${median} |`);
  }
}

main().catch((err) => {
  console.error(`Failed: ${err.cause?.message ?? err.message}`);
  process.exitCode = 1;
});
