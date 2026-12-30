const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

// Load PostgreSQL driver from backend
const backendRequire = createRequire(
    path.join(__dirname, '../../backend/package.json')
);

const { Client } = backendRequire('pg');

// Seed folder location
const seedsDir = path.join(__dirname, '../seeds');

async function seed() {

    if (!process.env.DATABASE_URL_DIRECT) {
        throw new Error('DATABASE_URL_DIRECT is not configured');
    }

    const databaseURL = new URL(
        process.env.DATABASE_URL_DIRECT
    );

    if (databaseURL.hostname.includes('-pooler')) {
        throw new Error('Direct database connection required');
    }

    databaseURL.searchParams.set('sslmode', 'verify-full');

    const files = fs.readdirSync(seedsDir)
        .filter(file => file.endsWith('.sql'))
        .sort();

    if (files.length === 0) {
        throw new Error('No seed SQL files found');
    }

    const client = new Client({
        connectionString: databaseURL.toString(),
        enableChannelBinding: true,
        connectionTimeoutMillis: 15000
    });

    let transactionStarted = false;

    try {
        await client.connect();

        console.log('Database connected successfully');

        await client.query('BEGIN');
        transactionStarted = true;

        // Prevent simultaneous migrations and seeding
        await client.query(
            'SELECT pg_advisory_xact_lock(842601)'
        );

        for (const file of files) {

            const sql = fs.readFileSync(
                path.join(seedsDir, file),
                'utf8'
            );

            await client.query(sql);

            console.log(`Seed processed: ${file}`);
        }

        await client.query('COMMIT');
        transactionStarted = false;

        console.log('All database seeds completed successfully');

    } catch (error) {

        if (transactionStarted) {
            await client.query('ROLLBACK').catch(() => {});
        }

        throw error;

    } finally {

        await client.end();
    }
}

seed().catch(error => {
    console.error(
        'Database seeding failed:',
        error.code || 'Configuration error'
    );

    process.exitCode = 1;
});