const express = require('express');

const {
    welcome,
    healthCheck
} = require('../controllers/healthController');

const router = express.Router();

router.get('/', welcome);

router.get('/api/health', healthCheck);

module.exports = router;