// F1: /api/refresh-token must put the new token in the cookie its role needs. Admin API routes
// read only adminToken, so an admin whose 24h adminToken expired must get adminToken back.
import './helpers/register.mjs';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startFakeBackend } from './helpers/fakeBackend.mjs';

let backend;
let POST;
let NextRequest;

before(async () => {
    backend = await startFakeBackend();
    process.env.BACKEND_URL = backend.url;
    ({ NextRequest } = await import('next/server'));
    ({ POST } = await import('../src/app/api/refresh-token/route.js'));
});
after(() => backend.close());

const refresh = (cookie) => POST(new NextRequest('http://localhost:4000/api/refresh-token', {
    method: 'POST',
    headers: cookie ? { cookie } : {},
}));

/** The cookies a response sets, as name -> { value, maxAge }. */
function setCookies(response) {
    return Object.fromEntries(response.cookies.getAll().map((c) => [c.name, { value: c.value, maxAge: c.maxAge }]));
}

test('admin whose adminToken expired gets adminToken back, not accessToken', async () => {
    // The browser dropped the expired adminToken; only the refresh token is left.
    const response = await refresh('refreshToken=refresh-admin');
    assert.equal(response.status, 200);
    const cookies = setCookies(response);
    assert.ok(cookies.adminToken?.value, 'sets adminToken');
    assert.equal(cookies.adminToken.maxAge, 60 * 60 * 24);
    assert.ok(!cookies.accessToken?.value, 'does not set accessToken');
});

test('the new adminToken is one the backend accepts as an admin', async () => {
    const { adminToken } = setCookies(await refresh('refreshToken=refresh-admin'));
    const res = await fetch(`${backend.url}/verify-auth`, { headers: { Authorization: `Bearer ${adminToken.value}` } });
    assert.equal(res.status, 200);
    assert.equal((await res.json()).role, 'admin');
});

test('an admin left with a stale accessToken (from the old bug) is moved back to adminToken', async () => {
    const cookies = setCookies(await refresh('refreshToken=refresh-admin; accessToken=stale'));
    assert.ok(cookies.adminToken?.value);
    assert.deepEqual(cookies.accessToken, { value: '', maxAge: 0 }, 'clears the stray accessToken');
});

test('students and teachers get accessToken, even if an adminToken cookie is present', async () => {
    for (const role of ['student', 'teacher']) {
        const cookies = setCookies(await refresh(`refreshToken=refresh-${role}; adminToken=whatever`));
        assert.ok(cookies.accessToken?.value, `${role}: sets accessToken`);
        assert.deepEqual(cookies.adminToken, { value: '', maxAge: 0 }, `${role}: clears adminToken`);
    }
});

test('no or revoked refresh token: 401 and no access cookie', async () => {
    const missing = await refresh(null);
    assert.equal(missing.status, 401);
    assert.deepEqual(setCookies(missing), {});

    const revoked = await refresh('refreshToken=refresh-revoked');
    assert.equal(revoked.status, 401);
    assert.deepEqual(setCookies(revoked), {});
});
