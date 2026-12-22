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

module.exports = { getInventory };
