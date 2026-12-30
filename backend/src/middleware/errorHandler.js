// Handle unknown API routes
const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found'
    });
};

// Centralized error handler
const errorHandler = (err, req, res, next) => {

    if (res.headersSent) {
        return next(err);
    }

    console.error(err.message);

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            success: false,
            message: 'Invalid JSON request'
        });
    }

    if (err.status === 413) {
        return res.status(413).json({
            success: false,
            message: 'Request body too large'
        });
    }

    res.status(500).json({
        success: false,
        message: 'Internal server error'
    });
};

module.exports = {
    notFound,
    errorHandler
};