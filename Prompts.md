# AI usage log

Tool: Claude Code

## 2026-12-21: Product schema and indexes

**Prompt**

> Create the Mongoose Product model with these fields: productName (String, required, trimmed), sku (String, required, unique, uppercase, trimmed), category (String, required, trimmed, stored lowercase so category filtering stays case-insensitive without breaking index use), price (Number, required, min 0), cost (Number, required, min 0), stockQuantity (Number, required, min 0, integer), reorderLevel (Number, required, min 0, integer) and lastUpdated (Date, default now). Declare indexes in the schema: unique on sku, a regular index on category, and a text index on productName. Also add compound indexes that support my sort patterns, such as { category: 1, price: 1 }, and a single index on price and one on stockQuantity. Explain in comments what each index is for, and why lastUpdated must be set explicitly on updates. Don't write any routes yet.

**Outcome**

- `models/Product.js` with the fields and seven indexes. `{ category: 1, stockQuantity: 1 }` was added as the second compound index.
- Checked offline: index declarations, field validation, and lowercasing of query filters.
- Index creation confirmed later on MongoDB Atlas. Query plans not yet checked.

## 2026-12-21: 50,000-product seeder

**Prompt**

> Write scripts/seed.js, a standalone script that connects using MONGO_URI and generates exactly 50,000 realistic products with @faker-js/faker: about 10 retail categories; names built from category-specific vocabulary, with plenty of laptops and wireless headphones; unique deterministic SKUs like AUR-ELEC-000123; cost between 40% and 85% of price; about 1% of stock at zero and about 15% at or below reorderLevel (10-100), the rest spread across 0-1000; lastUpdated across the last 90 days; insertMany in batches of 1,000 with ordered: false; print progress, total time and the index list after Product.syncIndexes(); print the database host and require --yes before deleting existing products; verify the count is exactly 50,000.

**Outcome**

- `scripts/seed.js`, with the vocabulary in `scripts/catalog.js` and the shared connection code in `config/db.js`.
- The 15% at or below reorderLevel includes the 1% at zero. The other 85% are above reorderLevel.
- `throwOnValidationError` is set, because `ordered: false` otherwise skips invalid documents without an error.
- Run on Atlas: 50,000 products verified, and a second run without `--yes` changed nothing. The `--yes` delete path was run later and reseeded 50,000 products.

## 2026-12-22: GET /api/inventory

**Prompt**

> Build GET /api/inventory accepting page, limit, search, category and sort. Validate the query with Zod (page ≥ 1, limit 1-100 default 50, search trimmed max 100, category string, sort from a whitelist of productName, price, stockQuantity, category, lastUpdated with optional -) and reject anything else with a 400, including NoSQL operator injection. Search with the text index, quoting each term so all words are required. Lowercase category. Always add _id as a secondary sort key. Run find (lean, skip, limit) and countDocuments in parallel. Respond with success, data and pagination. A page beyond the last returns empty data. Keep the controller thin and put filter building in a utility.

**Outcome**

- Route, controller, validator, middleware and `utils/buildInventoryQuery.js`.
- Problem found with `explain()`: adding `_id` to the sort made every non-search sort run in memory (50,000 documents examined). Ending each sort index in `_id` brought this to 50 documents examined for 50 returned.
- Known limit of quoted terms: `laptops` returns nothing, while `headphone` finds Headphones.

## 2026-12-22: GET /api/analytics

**Prompt**

> Build GET /api/analytics using a MongoDB aggregation pipeline only, with no JavaScript loops over records. Use $facet to return: a summary (totalSKUs, totalInventoryValue rounded to 2 decimals, outOfStockCount); the 10 lowest-stock products, with a tiebreaker on the biggest shortfall against reorderLevel; and value by category with each category's percentage, sorted descending. Explain the pipeline in comments. Measure the response time across 5 runs. If it is slow, show three parallel aggregations backed by an index on stockQuantity and compare.

**Outcome**

- `utils/analyticsPipeline.js`, with a controller and route.
- Five runs on Atlas from a local server: 360, 343, 375, 307, 298 ms. MongoDB execution time: 208 ms. Under the 500 ms target, so the parallel version was not built.
- Totals, low-stock order and category values matched an independent calculation over all 50,000 documents. The rounded percentages add up to 100.01.

## 2026-12-22: POST, PUT, GET by id and DELETE

**Prompt**

> Add POST /api/inventory and PUT /api/inventory/:id with Zod middleware returning 400 with { success, message: "Validation failed", errors: [{ field, message }] }. Require productName (1-200), sku (3-50), category, price and cost (finite, ≥ 0, no numeric strings), stockQuantity and reorderLevel (integers ≥ 0), rejecting unknown fields. Price cannot be lower than cost and stockQuantity cannot be negative, each with its own message. PUT replaces all editable fields, validates :id, returns 404 if missing, uses runValidators and sets lastUpdated on the server. Duplicate SKU returns 409 and POST returns 201. Add GET and DELETE by id with the same 400 and 404 handling.

**Outcome**

- `validators/product.js`, `middleware/validateId.js` and four controller functions.
- The price rule has a `when` condition, so it is reported even if another field is also invalid.
- Mongoose 9 deprecates `{ new: true }`, so `returnDocument: 'after'` is used instead.
- Success and error cases tested on Atlas with a temporary product, removed afterwards (50,000 before and after).

## 2026-12-22: Performance proof

**Prompt**

> Help me prove the performance requirements: explain("executionStats") commands for the three main queries and what to look for; how to drop an index temporarily to compare timings; check for performance traps (deep skips, regex search, extra fields); and a table template for response times, five warm runs each.

**Outcome**

- `scripts/explain.js`, `scripts/benchmark.js` and `PERFORMANCE.md` with commands, measured results and templates.
- Indexed category and price-sort queries examine 50 documents and the SKU lookup 1, against 50,000 without an index. The text search examines 1,334 because it has to sort every match.
- Local medians: search 104 ms, list 114 ms, analytics 295 ms.

## 2026-12-22: Postman collection

**Prompt**

> Create a Postman collection as exportable JSON with an environment variable baseUrl, covering the search, pagination with filter and sort, an invalid query, analytics, POST (201, price below cost, negative stock, duplicate SKU) and PUT (200, unknown id, "undefined" id). Add tests for status codes and, on the search, response time and at most 5 results. List the expected status and response shape for each.

**Outcome**

- `postman/` with the collection and a local environment (`baseUrl`, `maxResponseMs` = 500).
- A final request deletes the created product, so the run can be repeated.
- Run with Newman against a local server: 12 requests, 26 assertions, none failed. The first request after server start took 490 ms.
