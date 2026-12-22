const { z } = require('zod');

const SORT_FIELDS = ['productName', 'price', 'stockQuantity', 'category', 'lastUpdated'];
const SORT_VALUES = SORT_FIELDS.flatMap((field) => [field, `-${field}`]);

// Query values arrive as strings. Only plain digits are accepted, so "1.5",
// "1e3" and "" are rejected instead of being silently converted.
const positiveInt = (max) =>
  z
    .string()
    .regex(/^\d+$/, 'must be a whole number')
    .transform(Number)
    .pipe(z.number().int().min(1).max(max));

// strictObject rejects unknown keys, including ones such as "category[$ne]".
// z.string() rejects repeated params (?category=a&category=b), which are arrays.
const inventoryQuerySchema = z.strictObject({
  page: positiveInt(Number.MAX_SAFE_INTEGER).default(1),
  limit: positiveInt(100).default(50),
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(50).optional(),
  sort: z.enum(SORT_VALUES).default('productName'),
});

module.exports = { inventoryQuerySchema };
