const notFound = (req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
};

// Express 5 sends errors from async handlers here. Details are logged, and the
// client gets a generic message for server errors.
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({
    success: false,
    message: status >= 500 ? 'Something went wrong' : err.message,
  });
};

module.exports = { notFound, errorHandler };
