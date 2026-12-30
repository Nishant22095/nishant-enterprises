const express = require('express');

const {
    getCustomers,
    getCustomerById,
    updateCustomer
} = require('../controllers/customerController');

const {
    validateCustomerId,
    validateUpdateCustomer
} = require('../validators/customerValidator');

const { requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// Protect all customer routes
router.use(requireAdmin);

// Get all customers
router.get('/', getCustomers);

// Get customer details and history
router.get(
    '/:id',
    validateCustomerId,
    getCustomerById
);

// Update customer details
router.patch(
    '/:id',
    validateCustomerId,
    validateUpdateCustomer,
    updateCustomer
);

module.exports = router;