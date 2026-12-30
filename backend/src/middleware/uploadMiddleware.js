const multer = require('multer');

const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp'
];

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 10,
        fieldSize: 10 * 1024
    },

    fileFilter: (req, file, cb) => {
        if (!allowedTypes.includes(file.mimetype)) {
            const error = new Error(
                'Only JPG, PNG and WebP images are allowed'
            );

            error.statusCode = 400;
            return cb(error);
        }

        cb(null, true);
    }
});

module.exports = upload;