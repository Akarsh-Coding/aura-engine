# Aura Engine: performance evidence

50,000 products on MongoDB Atlas (server 8.0). Figures measured on 2026-12-22.

## 1. Explain plans

The quickest way, which runs the same queries the API builds:

```powershell
node scripts/explain.js
```

To show them by hand, use `mongosh` or the shell built into Compass, connected to the `aura-engine` database:

```js
// Search + category + sort
db.products.find({ $text: { $search: '"speaker"' }, category: "electronics" })
  .sort({ price: -1, _id: -1 }).limit(50).explain("executionStats")

// Category only
db.products.find({ category: "electronics" })
  .sort({ productName: 1, _id: 1 }).limit(50).explain("executionStats")

// Lookup by SKU
db.products.find({ sku: "AUR-GRDN-003000" }).limit(1).explain("executionStats")
```

In Compass without the shell: enter the same Filter, Sort and Limit on the Documents tab, then click **Explain**.

### What to look for

| Field | Good sign |
|---|---|
| `queryPlanner.winningPlan` (follow each `inputStage`) | `IXSCAN` or `EXPRESS_IXSCAN`, never `COLLSCAN` |
| `executionStats.totalDocsExamined` | close to `nReturned` |
| `executionStats.executionTimeMillis` | small, and smaller than without the index |

A `SORT` stage means the results were sorted in memory and not read in index order.

### Measured

| Query | Plan | Returned | Docs examined | ms |
|---|---|---|---|---|
| Search + category + sort | text `IXSCAN`, then `SORT` | 50 | 1,334 (667 matches, fetched twice) | 3 |
| Category only | `IXSCAN` | 50 | 50 | 1 |
| Lookup by SKU | `EXPRESS_IXSCAN` | 1 | 1 | 0 |

**The search query does not meet "docs examined close to returned", and that is expected.** MongoDB must read all 667 speakers to sort them by price, because the text index cannot also provide price order.

## 2. Before and after an index

| Query | With index | Without index |
|---|---|---|
| Category only | 50 docs, 1 ms | 50,000 docs, `COLLSCAN` + `SORT`, 36 ms |
| Lookup by SKU | 1 doc, 0 ms | 50,000 docs, `COLLSCAN`, 29 ms |
| Sort by price | 50 docs, 0 ms | 50,000 docs, `COLLSCAN` + `SORT`, 36 ms |

"Without index" was measured with `.hint({ $natural: 1 })`, which forces a full scan and changes nothing in the database.

To demonstrate with a real drop, use the price index (not unique, so no rule is lost while it is gone):

```js
// 1. Before: note the plan and timing
db.products.find().sort({ price: -1, _id: -1 }).limit(50).explain("executionStats")
// 2. Drop it, then run line 1 again
db.products.dropIndex("price_1__id_1")
// 3. Put it back, then run line 1 once more to confirm
db.products.createIndex({ price: 1, _id: 1 })
```

Do not restart the server between steps 2 and 3: it recreates missing indexes on startup. `node scripts/createIndexes.js` also restores any that are missing.

## 3. Performance traps checked

| Trap | Finding | Action |
|---|---|---|
| Deep pages | `page=1000` walks 50,000 index keys to return 50 rows (36 ms). Cost grows with the page number. | Acceptable at this size. For much larger data, page from the last seen value instead of using `skip`. |
| Regex search | None. Search uses the text index. | None. The trade-off is that partial words do not match. |
| Common search terms | `pro` matches 4,955 products, all sorted in memory (27 ms). | Acceptable. |
| Extra fields | The list returns every field. Only `__v` is unused: 3.4% of the payload. | Not worth changing. |
| Counting on every request | `countDocuments` took about the same time as `estimatedDocumentCount` (74 and 70 ms, mostly network). | Keep the exact count. |
| Analytics | Reads all 50,000 products on every request. | Under 500 ms. Cache it if that changes. |

## 4. Response times

With the server running (`npm start`), this makes one warm-up request, then five timed runs of each:

```powershell
node scripts/benchmark.js
```

For a deployed server, add its address: `node scripts/benchmark.js https://your-app.onrender.com`

### Local server to Atlas (milliseconds)

| Request | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Median |
|---|---|---|---|---|---|---|
| `/api/inventory?search=laptop&limit=5` | 104 | 98 | 106 | 99 | 113 | 104 |
| `/api/inventory?page=1&limit=50` | 118 | 105 | 114 | 111 | 118 | 114 |
| `/api/analytics` | 284 | 295 | 295 | 346 | 296 | 295 |

### Deployed server (fill in; milliseconds)

| Request | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Median |
|---|---|---|---|---|---|---|
| `/api/inventory?search=laptop&limit=5` | | | | | | |
| `/api/inventory?page=1&limit=50` | | | | | | |
| `/api/analytics` | | | | | | |

A sleeping free-tier server makes the first request much slower, so warm it before recording.

## 5. Lines for the demo

- "Search returns 667 laptops out of 50,000 products in about a tenth of a second."
- "The dashboard totals all 50,000 products in about 0.3 seconds, inside the database."
- "Without its index, a price sort reads all 50,000 products. With it, 50."

These times are from a local server. Re-measure after deployment before quoting them.
