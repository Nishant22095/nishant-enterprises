const express = require('express');

const {
    getServices,
    getServiceBySlug,
    getAdminServices,
    createService,
    updateService
} = require('../controllers/serviceController');

const {
    validateServiceId,
    validateServiceSlug,
    validateCreateService,
    validateUpdateService
} = require('../validators/serviceValidator');

const { requireAdmin, requireOwner } = require('../middleware/authMiddleware');

const router = express.Router();

// Get all active services (Public)
router.get('/', getServices);

// Get all services (Admin)
router.get('/admin', requireAdmin, getAdminServices);

// Get individual active service (Public)
router.get(
    '/:slug',
    validateServiceSlug,
    getServiceBySlug
);

// Create new service (Owner only)
router.post(
    '/',
    requireAdmin,
    requireOwner,
    validateCreateService,
    createService
);

// Update existing service (Owner only)
router.patch(
    '/:id',
    requireAdmin,
    requireOwner,
    validateServiceId,
    validateUpdateService,
    updateService
);

module.exports = router;