const notFound = (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
};

// Express 5 sends errors from async handlers here. Details are logged, and the
// client gets a generic message for server errors.
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  // MongoDB's unique index rejected the write.
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: `A product with SKU "${err.keyValue?.sku}" already exists`,
    });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: [{ field: 'body', message: 'Request body is not valid JSON' }],
    });
  }

  const status = err.status || 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({
    success: false,
    message: status >= 500 ? 'Something went wrong' : err.message,
  });
};

module.exports = { notFound, errorHandler };
