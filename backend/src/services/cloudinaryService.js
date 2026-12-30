const cloudinary = require('../config/cloudinary');

function isValidImage(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
        return false;
    }

    const isJPEG =
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff;

    const isPNG =
        buffer.subarray(0, 8).equals(
            Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        );

    const isWebP =
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP';

    return isJPEG || isPNG || isWebP;
}

async function uploadImage(buffer) {
    if (!isValidImage(buffer)) {
        const error = new Error('Invalid image file');
        error.statusCode = 400;
        throw error;
    }

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: 'nishant-enterprises/gallery',
                resource_type: 'image',
                allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
                transformation: [
                    {
                        width: 1920,
                        height: 1920,
                        crop: 'limit',
                        quality: 'auto:good'
                    }
                ],
                format: 'webp',
                unique_filename: true,
                overwrite: false
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                resolve({
                    image_url: result.secure_url,
                    public_id: result.public_id
                });
            }
        );

        stream.end(buffer);
    });
}

async function deleteImage(publicId) {
    return cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true
    });
}

module.exports = {
    uploadImage,
    deleteImage
};