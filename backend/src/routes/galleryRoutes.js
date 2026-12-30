const express = require('express');

const {
    getGallery,
    getAdminGallery,
    createGalleryImage,
    updateGalleryImage,
    deleteGalleryImage
} = require('../controllers/galleryController');

const {
    validateGalleryId,
    validateCreateGallery,
    validateUpdateGallery
} = require('../validators/galleryValidator');

const { requireAdmin, requireOwner } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const router = express.Router();

// Public route
router.get('/', getGallery);

// Protected admin routes
router.use(requireAdmin);

router.get('/admin', getAdminGallery);
const { getPlacements, saveCovers, saveRecentWork } = require('../controllers/galleryPlacementsController');
router.get('/placements/:serviceId', getPlacements);
router.patch('/placements/:serviceId/covers', requireOwner, saveCovers);
router.patch('/placements/:serviceId/recent-work', saveRecentWork);

router.post(
    '/',
    upload.single('image'),
    validateCreateGallery,
    createGalleryImage
);

router.patch(
    '/:id',
    validateGalleryId,
    validateUpdateGallery,
    updateGalleryImage
);

router.delete(
    '/:id',
    requireOwner,
    validateGalleryId,
    deleteGalleryImage
);

module.exports = router;
