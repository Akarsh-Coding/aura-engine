const Product = require('../models/Product');
const buildInventoryQuery = require('../utils/buildInventoryQuery');

async function getInventory(req, res) {
  const { page } = res.locals.query;
  const { filter, sort, skip, limit } = buildInventoryQuery(res.locals.query);

  const [data, totalRecords] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  const totalPages = Math.ceil(totalRecords / limit);

  res.json({
    success: true,
    data,
    pagination: { totalRecords, totalPages, currentPage: page, hasNextPage: page < totalPages },
  });
}

// Sends the product, or a 404 when the lookup found none.
function sendProduct(res, product) {
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }
  return res.json({ success: true, data: product });
}

// A duplicate SKU makes create or update throw; errorHandler answers 409.
async function createProduct(req, res) {
  const product = await Product.create(res.locals.body);
  res.status(201).json({ success: true, data: product });
}

async function getProduct(req, res) {
  sendProduct(res, await Product.findById(req.params.id).lean());
}

async function updateProduct(req, res) {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { ...res.locals.body, lastUpdated: new Date() },
    // returnDocument: 'after' is Mongoose 9's replacement for { new: true }.
    { returnDocument: 'after', runValidators: true },
  ).lean();
  sendProduct(res, product);
}

async function deleteProduct(req, res) {
  sendProduct(res, await Product.findByIdAndDelete(req.params.id).lean());
}

module.exports = { getInventory, createProduct, getProduct, updateProduct, deleteProduct };
