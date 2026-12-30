// Welcome API
const welcome = (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to Nishant Enterprises API'
    });
};

// Health check API
const healthCheck = (req, res) => {
    res.status(200).json({
        success: true,
        status: 'healthy',
        service: 'Nishant Enterprises Backend'
    });
};

module.exports = {
    welcome,
    healthCheck
};