const { Router } = require('express');
const controller = require('../controllers/inventoryController');
const validate = require('../middleware/validate');
const validateId = require('../middleware/validateId');
const { inventoryQuerySchema } = require('../validators/inventoryQuery');
const { productSchema } = require('../validators/product');

const router = Router();

router
  .route('/')
  .get(validate(inventoryQuerySchema, 'query'), controller.getInventory)
  .post(validate(productSchema), controller.createProduct);

router
  .route('/:id')
  .all(validateId)
  .get(controller.getProduct)
  .put(validate(productSchema), controller.updateProduct)
  .delete(controller.deleteProduct);

module.exports = router;
