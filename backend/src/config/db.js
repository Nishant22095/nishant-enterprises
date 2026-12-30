const { Pool } = require('pg');

// Check database environment variable
if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured');
}

// Configure secure database connection
const databaseURL = new URL(process.env.DATABASE_URL);

databaseURL.searchParams.set('sslmode', 'verify-full');

// Create PostgreSQL connection pool
const pool = new Pool({
    connectionString: databaseURL.toString(),
    enableChannelBinding: true,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000
});

// Handle unexpected database connection errors
pool.on('error', (err) => {
    console.error('Unexpected database connection error:', err.code || 'UNKNOWN');
});

module.exports = pool;