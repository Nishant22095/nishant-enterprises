const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

// Load PostgreSQL driver from backend
const backendRequire = createRequire(
    path.join(__dirname, '../../backend/package.json')
);

const { Client } = backendRequire('pg');

// Migration folder location
const migrationsDir = path.join(__dirname, '../migrations');

async function migrate() {

    if (!process.env.DATABASE_URL_DIRECT) {
        throw new Error('DATABASE_URL_DIRECT is not configured');
    }

    const databaseURL = new URL(process.env.DATABASE_URL_DIRECT);

    if (databaseURL.hostname.includes('-pooler')) {
        throw new Error('Direct database connection required');
    }

    databaseURL.searchParams.set('sslmode', 'verify-full');

    const client = new Client({
        connectionString: databaseURL.toString(),
        enableChannelBinding: true,
        connectionTimeoutMillis: 15000
    });

    try {
        await client.connect();

        console.log('Database connected successfully');

        await client.query('BEGIN');

        // Prevent simultaneous migration execution
        await client.query('SELECT pg_advisory_xact_lock(842601)');

        // Track executed migrations
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                filename VARCHAR(255) NOT NULL UNIQUE,
                executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
        `);

        const files = fs.readdirSync(migrationsDir)
            .filter(file => file.endsWith('.sql'))
            .sort();

        for (const file of files) {

            const existing = await client.query(
                'SELECT id FROM schema_migrations WHERE filename = $1',
                [file]
            );

            if (existing.rowCount > 0) {
                console.log(`Skipped: ${file}`);
                continue;
            }

            const sql = fs.readFileSync(
                path.join(migrationsDir, file),
                'utf8'
            );

            await client.query(sql);

            await client.query(
                'INSERT INTO schema_migrations (filename) VALUES ($1)',
                [file]
            );

            console.log(`Executed: ${file}`);
        }

        await client.query('COMMIT');

        console.log('All database migrations completed successfully');

    } catch (error) {

        await client.query('ROLLBACK').catch(() => {});

        throw error;

    } finally {

        await client.end();
    }
}

migrate().catch(error => {
    console.error('Migration failed:', error.code || 'Configuration error');
    process.exitCode = 1;
});