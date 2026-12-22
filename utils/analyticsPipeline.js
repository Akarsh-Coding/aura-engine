// Dashboard analytics, computed entirely inside MongoDB.

const stockValue = { $multiply: ['$price', '$stockQuantity'] };
const money = (value) => ({ $round: [value, 2] });

// Totals over every product: one group (_id: null) holding the count and value.
const totals = [
  {
    $group: {
      _id: null,
      totalSKUs: { $sum: 1 },
      totalInventoryValue: { $sum: stockValue },
    },
  },
];

// Keep only products with no stock, then count them.
const outOfStock = [{ $match: { stockQuantity: 0 } }, { $count: 'count' }];

const lowStock = [
  // Lowest stock first. Products with equal stock are ordered by the biggest
  // shortfall (reorderLevel - stockQuantity): for equal stock that is simply the
  // highest reorderLevel. _id keeps the order identical on every request.
  { $sort: { stockQuantity: 1, reorderLevel: -1, _id: 1 } },
  // Directly after $sort, so MongoDB only keeps the best 10 while sorting.
  { $limit: 10 },
  // Return only the fields the chart needs.
  { $project: { _id: 0, productName: 1, sku: 1, stockQuantity: 1, reorderLevel: 1 } },
];

const valuationByCategory = [
  // One document per category with its stock value.
  { $group: { _id: '$category', totalValue: { $sum: stockValue } } },
  // Add the value of all categories to each one, for the percentage.
  {
    $setWindowFields: {
      output: {
        grandTotal: { $sum: '$totalValue', window: { documents: ['unbounded', 'unbounded'] } },
      },
    },
  },
  // Largest slice first, sorted on the unrounded value.
  { $sort: { totalValue: -1, _id: 1 } },
  {
    $project: {
      _id: 0,
      category: '$_id',
      totalValue: money('$totalValue'),
      // The condition avoids dividing by zero when nothing is in stock.
      percentage: {
        $cond: [
          { $eq: ['$grandTotal', 0] },
          0,
          money({ $multiply: [{ $divide: ['$totalValue', '$grandTotal'] }, 100] }),
        ],
      },
    },
  },
];

const analyticsPipeline = [
  // $facet reads the collection once and feeds every product to each
  // sub-pipeline. Each one returns an array.
  { $facet: { totals, outOfStock, lowStock, valuationByCategory } },
  // Shape the response. $ifNull supplies 0 when an array is empty.
  {
    $project: {
      summary: {
        totalSKUs: { $ifNull: [{ $first: '$totals.totalSKUs' }, 0] },
        totalInventoryValue: money({ $ifNull: [{ $first: '$totals.totalInventoryValue' }, 0] }),
        outOfStockCount: { $ifNull: [{ $first: '$outOfStock.count' }, 0] },
      },
      lowStock: 1,
      valuationByCategory: 1,
    },
  },
];

module.exports = analyticsPipeline;
