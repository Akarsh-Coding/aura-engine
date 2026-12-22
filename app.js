const express = require('express');
const inventoryRoutes = require('./routes/inventoryRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(express.json());
app.use('/api/inventory', inventoryRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
