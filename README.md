# Aura Engine

A backend for an inventory dashboard that searches, filters and summarises 50,000 products without sending them all to the browser.

Built with Node.js, Express 5, MongoDB (Mongoose) and Zod.

## Status

| Part | State |
|---|---|
| Product model and indexes | Done |
| 50,000-product seeder | Done |
| `GET /api/inventory`: search, filter, sort, pagination | Done |
| `GET /api/analytics` | Done |
| Create, read, update and delete with validation | Done |
| Performance evidence and Postman collection | Done |
| Deployment | Not started |
| Demo video | Not started |

## Setup

You need Node.js 26 and a MongoDB database, such as a MongoDB Atlas cluster.

Install the packages:

```powershell
npm install
```

Create your settings file:

```powershell
Copy-Item .env.example .env
```

Put your connection string in `.env`. Git ignores this file; never commit it.

| Variable | Required | Meaning |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string, ending in the database name |
| `PORT` | No | Server port, default `5000` |

Load the 50,000 products and build the indexes:

```powershell
node scripts/seed.js
```

This takes about 3 minutes on Atlas. If products already exist it changes nothing. To delete them and reseed, run `node scripts/seed.js --yes`.

Start the server:

```powershell
npm start
```

## API

Base URL: `http://localhost:5000`

| Method and path | Purpose | Success |
|---|---|---|
| `GET /api/inventory` | List products | 200 |
| `GET /api/inventory/:id` | One product | 200 |
| `POST /api/inventory` | Create a product | 201 |
| `PUT /api/inventory/:id` | Replace a product's editable fields | 200 |
| `DELETE /api/inventory/:id` | Delete a product | 200 |
| `GET /api/analytics` | Dashboard figures | 200 |

### List parameters

| Parameter | Rules | Default |
|---|---|---|
| `page` | Whole number, 1 or more | `1` |
| `limit` | Whole number, 1 to 100 | `50` |
| `search` | Up to 100 characters; every word must match | none |
| `category` | Up to 50 characters, any letter case | none |
| `sort` | `productName`, `price`, `stockQuantity`, `category` or `lastUpdated`; prefix `-` for descending | `productName` |

Any other parameter is rejected with a 400.

Example: `/api/inventory?search=laptop&category=electronics&sort=-price&page=2&limit=5`

```json
{
  "success": true,
  "data": [],
  "pagination": { "totalRecords": 667, "totalPages": 134, "currentPage": 2, "hasNextPage": true }
}
```

(`data` is shortened here.)

### Product body for POST and PUT

```json
{
  "productName": "Demo Barcode Scanner",
  "sku": "DEMO-001",
  "category": "electronics",
  "price": 49.99,
  "cost": 30,
  "stockQuantity": 25,
  "reorderLevel": 10
}
```

All seven fields are required, and no others are accepted.

- `price` cannot be lower than `cost`.
- `stockQuantity` and `reorderLevel` are whole numbers, 0 or more.
- Numbers must be JSON numbers, not strings.
- `sku` is stored in upper case and must be unique. `category` is stored in lower case.
- The server sets `lastUpdated`.

### Analytics

Returns three results, calculated inside MongoDB:

- `summary`: total SKUs, total inventory value and out-of-stock count
- `lowStock`: the 10 products with the least stock, largest shortfall first
- `valuationByCategory`: stock value and percentage for each category

### Errors

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "price", "message": "Price ($5) cannot be lower than cost ($10)" }]
}
```

| Status | Meaning |
|---|---|
| 400 | Invalid query, body or id |
| 404 | Product or route not found |
| 409 | SKU already exists |
| 500 | Unexpected server error |

`errors` is included only with validation failures.

## Testing and performance

- **Postman:** import both files from `postman/`, select **Aura Engine - local** and run the collection in order.
- **Query plans:** `node scripts/explain.js`
- **Response times:** `node scripts/benchmark.js` while the server is running

Measured from a local server against Atlas, the median times were 104 ms for a search, 114 ms for a list page and 295 ms for analytics. Details are in [PERFORMANCE.md](PERFORMANCE.md).

## Project layout

```text
app.js            Express app
server.js         Connects to the database and starts the app
config/           Database connection
models/           Product schema and indexes
routes/           URL routing
controllers/      Request handlers
validators/       Zod schemas
middleware/       Validation and error handling
utils/            Query builder and analytics pipeline
scripts/          Seeder, index creation, explain and benchmark
postman/          Collection and environment
```

## Known limitations

- **No authentication.** Anyone who can reach the server can create, change or delete products.
- **No CORS headers.** A browser frontend on another address cannot call the API yet.
- **Search matches words, not parts of words.** `head` does not find Headphones, and `laptops` does not find Laptop.
- **No stock or price range filters.**
- **Deep pages get slower**, because MongoDB walks past every skipped result.

## AI use

Built with Claude Code. Prompts and outcomes are logged in [Prompts.md](Prompts.md).
