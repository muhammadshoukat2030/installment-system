const express = require('express');
const {
  listCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  archiveCustomer,
} = require('../controllers/customerController');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

router.get('/', listCustomers);
router.post('/', createCustomer);
router.get('/:id', getCustomer);
router.put('/:id', updateCustomer);
router.delete('/:id', archiveCustomer);

module.exports = router;
