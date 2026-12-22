const Product = require('../models/Product');
const analyticsPipeline = require('../utils/analyticsPipeline');

async function getAnalytics(req, res) {
  // $facet always returns exactly one document.
  const [data] = await Product.aggregate(analyticsPipeline);
  res.json({ success: true, data });
}

module.exports = { getAnalytics };
