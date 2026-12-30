const deployment = require('./deployment');
const allowedOrigins = deployment.origin ? [deployment.origin] : [];

// CORS configuration
const corsOptions = {

    origin: function (origin, callback) {

        if (!origin) {
            return callback(null, false);
        }

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(null, false);
    },

    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS'
    ],

    allowedHeaders: [
        'Content-Type',
        'Authorization'
    ],

    credentials: false,

    optionsSuccessStatus: 204,

    maxAge: 600
};

module.exports = corsOptions;