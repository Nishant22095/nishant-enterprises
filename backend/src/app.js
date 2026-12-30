const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

// Configuration
const deployment = require('./config/deployment');
const corsOptions = require('./config/cors');

// Middleware
const requestLogger = require('./middleware/requestLogger');

const {
    notFound,
    errorHandler
} = require('./middleware/errorHandler');

const {
    apiLimiter,
    loginLimiter,
    passwordRecoveryLimiter,
    passwordUpdateLimiter
} = require('./middleware/rateLimiter');

// Routes
const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const { authProxy } = require('./services/authProxy');
const enquiryRoutes = require('./routes/enquiryRoutes');
const customerRoutes = require('./routes/customerRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const galleryRoutes = require('./routes/galleryRoutes');
const businessSettingsRoutes = require('./routes/businessSettingsRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const exportRoutes = require('./routes/exportRoutes');
const activityLogRoutes = require('./routes/activityLogRoutes');
const employeeRoutes = require('./routes/employeeRoutes');

// Initialize Express
const app = express();

// Request logging
app.use(requestLogger);

// Security headers
app.use(helmet());

// CORS configuration
app.use(cors(corsOptions));

// General API rate limiting
app.use('/api', (req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
app.use('/api', apiLimiter);

// JSON request body size limit
app.use(express.json({ limit: '20kb' }));

// Register routes
app.use('/', healthRoutes);
app.use('/api/auth/verification', require('./routes/emailVerificationRoutes'));
app.use('/api/auth', authRoutes);

// Dedicated authentication rate limiting
app.post('/api/auth/proxy/sign-in/email', loginLimiter);
app.post('/api/auth/proxy/request-password-reset', passwordRecoveryLimiter);
app.post('/api/auth/proxy/reset-password', passwordUpdateLimiter);
app.post('/api/auth/proxy/change-password', passwordUpdateLimiter);

// Explicitly configured authentication proxy
if (deployment.authEnabled) {
    app.use('/api/auth/proxy', authProxy);
}
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/gallery', galleryRoutes);
app.use('/api/business-settings', businessSettingsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/activity-logs', activityLogRoutes);
app.use('/api/employees', employeeRoutes);

// Handle unknown routes
app.use(notFound);

// Centralized error handling
app.use(errorHandler);

module.exports = app;



