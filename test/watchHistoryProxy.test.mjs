// Sessions on every watch-history proxy: without one the backend is never called, and with one the
// backend gets that session's token. Bodies, statuses and queries are in watchProxies.test.mjs.
import './helpers/register.mjs';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { startFakeBackend } from './helpers/fakeBackend.mjs';

const SAVE = { lecture_id: 7, progress: 40, current_time: 241 };

// [method, path, route file under src/app/api/watch-history, what the backend is asked for]
const ROUTES = [
    ['GET', '/api/watch-history', 'route.js', 'GET /watch-history'],
    ['POST', '/api/watch-history', 'route.js', 'POST /watch-history'],
    ['POST', '/api/watch-history/progress', 'progress/route.js', 'POST /watch-history'],
    ['PUT', '/api/watch-history/progress', 'progress/route.js', 'POST /watch-history'],
    ['GET', '/api/watch-history/recent', 'recent/route.js', 'GET /watch-history/recent?limit=5'],
    ['GET', '/api/watch-history/getVideoProgress/7', 'getVideoProgress/[lectureId]/route.js', 'GET /getVideoProgress/7'],
];

let backend;
let NextRequest;
const tokens = []; // the Authorization header of each backend request

before(async () => {
    backend = await startFakeBackend({
        extra: (req) => {
            tokens.push(req.headers.authorization);
            return [200, { ok: true }];
        },
    });
    process.env.BACKEND_URL = backend.url;
    ({ NextRequest } = await import('next/server'));
});
after(() => backend.close());
beforeEach(() => {
    backend.calls.length = 0;
    tokens.length = 0;
});

async function call([method, path, file], cookie) {
    const route = await import(`../src/app/api/watch-history/${file}`);
    const hasBody = method !== 'GET';
    const request = new NextRequest(`http://localhost:4000${path}`, {
        method,
        headers: { ...(cookie ? { cookie } : {}), ...(hasBody ? { 'content-type': 'application/json' } : {}) },
        ...(hasBody ? { body: JSON.stringify(SAVE) } : {}),
    });
    return route[method](request, { params: Promise.resolve({ lectureId: '7' }) });
}

for (const route of ROUTES) {
    const [method, path, , backendCall] = route;

    test(`${method} ${path}: no session is a 401 and the backend is not called`, async () => {
        const response = await call(route);
        assert.equal(response.status, 401);
        assert.deepEqual(backend.calls, []);
    });

    for (const [role, cookie] of [['student', 'accessToken'], ['admin', 'adminToken']]) {
        test(`${method} ${path}: ${role} ${cookie} is sent as the bearer token`, async () => {
            const response = await call(route, `${cookie}=${role}-token`);
            assert.equal(response.status, 200);
            assert.deepEqual(backend.calls, [backendCall]);
            assert.deepEqual(tokens, [`Bearer ${role}-token`]);
        });
    }
}
