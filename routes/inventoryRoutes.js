const { Router } = require('express');
const { getInventory } = require('../controllers/inventoryController');
const validate = require('../middleware/validate');
const { inventoryQuerySchema } = require('../validators/inventoryQuery');

const router = Router();

router.get('/', validate(inventoryQuerySchema, 'query'), getInventory);

module.exports = router;
