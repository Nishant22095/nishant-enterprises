const express = require('express');

const {
    getBusinessSettings,
    updateBusinessSettings
} = require('../controllers/businessSettingsController');

const {
    validateBusinessSettings
} = require('../validators/businessSettingsValidator');

const {
    requireAdmin,
    requireOwner
} = require('../middleware/authMiddleware');

const router = express.Router();

// Public route
router.get('/', getBusinessSettings);

// Owner-only route
router.patch(
    '/',
    requireAdmin,
    requireOwner,
    validateBusinessSettings,
    updateBusinessSettings
);

module.exports = router;