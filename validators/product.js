// Body schema for POST and PUT. PUT replaces every editable field, so both use
// the same schema and price can always be compared with cost.
const { z } = require('zod');

const text = (min, max) => z.string().trim().min(min).max(max);
// z.number() rejects numeric strings, NaN and Infinity.
const money = () => z.number().min(0);

const bothAreNumbers = ({ value }) =>
  typeof value?.price === 'number' && typeof value?.cost === 'number';

const productSchema = z
  .object({
    productName: text(1, 200),
    sku: text(3, 50),
    category: text(1, 50),
    price: money(),
    cost: money(),
    stockQuantity: z
      .number()
      .int()
      .refine((quantity) => quantity >= 0, 'Stock quantity cannot be negative'),
    reorderLevel: z.number().int().min(0),
  })
  // Rejects unknown fields, including lastUpdated and _id.
  .strict()
  .refine((product) => product.price >= product.cost, {
    path: ['price'],
    error: ({ input }) => `Price ($${input.price}) cannot be lower than cost ($${input.cost})`,
    // Report this even when another field is also invalid.
    when: bothAreNumbers,
  });

module.exports = { productSchema };
