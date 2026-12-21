# AI usage log

Tool: Claude Code

## 2026-12-21: Product schema and indexes

**Prompt**

> Create the Mongoose Product model with these fields: productName (String, required, trimmed), sku (String, required, unique, uppercase, trimmed), category (String, required, trimmed, stored lowercase so category filtering stays case-insensitive without breaking index use), price (Number, required, min 0), cost (Number, required, min 0), stockQuantity (Number, required, min 0, integer), reorderLevel (Number, required, min 0, integer) and lastUpdated (Date, default now). Declare indexes in the schema: unique on sku, a regular index on category, and a text index on productName. Also add compound indexes that support my sort patterns, such as { category: 1, price: 1 }, and a single index on price and one on stockQuantity. Explain in comments what each index is for, and why lastUpdated must be set explicitly on updates. Don't write any routes yet.

**Outcome**

- `models/Product.js` with the fields and seven indexes. `{ category: 1, stockQuantity: 1 }` was added as the second compound index.
- Checked offline: index declarations, field validation, and lowercasing of query filters.
- Not yet checked: index creation and query plans on a running MongoDB.
