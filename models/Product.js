const mongoose = require('mongoose');

const wholeNumber = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number',
};

const productSchema = new mongoose.Schema({
  productName: {
    type: String,
    required: true,
    trim: true,
  },
  // unique is declared with the other indexes below.
  sku: {
    type: String,
    required: true,
    uppercase: true,
    trim: true,
  },
  // Stored lowercase so a plain equality match is case-insensitive and can use
  // the index (a case-insensitive regex could not use it efficiently).
  // Mongoose also lowercases this value in find() and update filters, but NOT
  // inside aggregate() pipelines: lowercase it yourself before a $match.
  category: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  cost: {
    type: Number,
    required: true,
    min: 0,
  },
  // min and the integer check do not run on updateOne/findByIdAndUpdate unless
  // the call passes { runValidators: true }.
  stockQuantity: {
    type: Number,
    required: true,
    min: 0,
    validate: wholeNumber,
  },
  reorderLevel: {
    type: Number,
    required: true,
    min: 0,
    validate: wholeNumber,
  },
  // The default only fills this in when a document is first inserted. It is not
  // refreshed by save() on an existing document, updateOne, findByIdAndUpdate or
  // bulkWrite, so every update must set it explicitly:
  //   Product.findByIdAndUpdate(id, { ...changes, lastUpdated: new Date() })
  // Set it after spreading client input, so a client cannot choose the value.
  lastUpdated: {
    type: Date,
    default: Date.now,
  },
});

// Indexes. Mongoose builds these automatically (autoIndex) when the app
// connects. If autoIndex is ever turned off, run Product.createIndexes().

// SKU lookups, and rejects a second product with the same SKU (error E11000).
productSchema.index({ sku: 1 }, { unique: true });

// Category dropdown filter and grouping by category. The compound indexes below
// also start with category and could serve these; kept because the brief asks
// for an index on category.
productSchema.index({ category: 1 });

// Omnisearch with { $text: { $search: term } }. Matches whole words and their
// stems ("headphone" finds "Headphones"), not partial words ("head" does not).
// MongoDB allows only one text index per collection.
productSchema.index({ productName: 'text' });

// Filter by category, then sort or range-filter by price (either direction).
productSchema.index({ category: 1, price: 1 });

// Filter by category, then sort or range-filter by stock level.
productSchema.index({ category: 1, stockQuantity: 1 });

// Price range filter and price sort across all categories.
productSchema.index({ price: 1 });

// Stock slider (e.g. under 20), out-of-stock count and the "Restock Priority"
// lowest-stock list across all categories.
productSchema.index({ stockQuantity: 1 });

module.exports = mongoose.model('Product', productSchema);
