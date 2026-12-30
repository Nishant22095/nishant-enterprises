const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const {
    createLimiter
} = require('../src/middleware/rateLimiter');

const app = express();

let server;
let baseURL;

// Create limiter for testing
const testLimiter = createLimiter(
    3,
    'Too many test requests.'
);

// Temporary test route
app.get('/test-limit', testLimiter, (req, res) => {
    res.status(200).json({
        success: true
    });
});

// Start temporary server
before(async () => {
    await new Promise((resolve, reject) => {
        server = app.listen(0, '127.0.0.1', resolve);
        server.once('error', reject);
    });

    baseURL = `http://127.0.0.1:${server.address().port}`;
});

// Stop temporary server
after(async () => {
    await new Promise((resolve) => {
        server.close(resolve);
    });
});

// Test rate limiting
test('Rate limiter blocks requests after limit', async () => {

    // First three requests should succeed
    for (let i = 1; i <= 3; i++) {

        const response = await fetch(
            `${baseURL}/test-limit`
        );

        assert.equal(response.status, 200);

        const data = await response.json();

        assert.equal(data.success, true);
    }

    // Fourth request should be blocked
    const response = await fetch(
        `${baseURL}/test-limit`
    );

    const data = await response.json();

    assert.equal(response.status, 429);
    assert.equal(data.success, false);
    assert.equal(data.message, 'Too many test requests.');
    assert.ok(response.headers.has('retry-after'));
});