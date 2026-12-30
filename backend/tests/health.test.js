const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');

let server;
let baseURL;

// Start temporary test server
before(async () => {
    await new Promise((resolve) => {
        server = app.listen(0, '127.0.0.1', resolve);
    });

    baseURL = `http://127.0.0.1:${server.address().port}`;
});

// Stop test server
after(async () => {
    await new Promise((resolve) => server.close(resolve));
});

// Test 1: Welcome API
test('Welcome API returns 200', async () => {
    const response = await fetch(`${baseURL}/`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.success, true);
});

// Test 2: Health API
test('Health API returns healthy status', async () => {
    const response = await fetch(`${baseURL}/api/health`);
    const data = await response.json();

    assert.equal(response.status, 200);
    assert.equal(data.success, true);
    assert.equal(data.status, 'healthy');
});

// Test 3: Unknown API
test('Unknown API returns 404', async () => {
    const response = await fetch(`${baseURL}/api/xyz`);
    const data = await response.json();

    assert.equal(response.status, 404);
    assert.equal(data.success, false);
});

// Test 4: Invalid JSON
test('Invalid JSON returns 400', async () => {
    const response = await fetch(`${baseURL}/api/health`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: '{'
    });

    const data = await response.json();

    assert.equal(response.status, 400);
    assert.equal(data.success, false);
    assert.equal(data.message, 'Invalid JSON request');
});
// Test 5: Request body size limit
test('Oversized JSON returns 413', async () => {

    const largeData = {
        message: 'A'.repeat(25 * 1024)
    };

    const response = await fetch(`${baseURL}/api/health`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(largeData)
    });

    const data = await response.json();

    assert.equal(response.status, 413);
    assert.equal(data.success, false);
    assert.equal(data.message, 'Request body too large');
});