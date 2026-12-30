// Teachers' emails are for signed-in users: the backend sends them only with a good access token,
// answers 403 to a bad one, and has the guest version for a request with none. These routes must
// say who is asking, renew a session that can be renewed, and fall back to the guest version
// (never an error or an empty list) when it can't.
import './helpers/register.mjs';
import { test, before, after, beforeEach, describe } from 'node:test';
import assert from 'node:assert/strict';
import { fakeJwt, startFakeBackend } from './helpers/fakeBackend.mjs';

const EMAIL = 'alice@example.com';
const alice = (email) => ({ id: 1, name: 'Alice', ...(email && { email }) });

// What the backend answers for each path, with or without the email.
const ANSWERS = {
    '/api/teachers': (email) => ({ teachers: [alice(email)], pagination: { totalCount: 1 } }),
    '/api/teachers/1': (email) => ({ ...alice(email), courses: [] }),
    '/search': (email) => ({ teachers: [alice(email)], courses: [], lectures: [], totalCount: 1 }),
    '/quick-search': (email) => ({ suggestions: [{ type: 'teacher', id: 1, title: 'Alice', subtitle: email ?? null }] }),
};

const ROUTES = [
    { name: 'GET /api/teachers', file: 'teachers', url: '/api/teachers?page=1&limit=12&search=alice', backend: '/api/teachers' },
    { name: 'GET /api/teachers/1', file: 'teachers/[id]', url: '/api/teachers/1', backend: '/api/teachers/1' },
    { name: 'POST /api/search', file: 'search', url: '/api/search', backend: '/search', body: { query: 'alice' } },
    { name: 'GET /api/quick-search', file: 'quick-search', url: '/api/quick-search?q=alice&limit=8', backend: '/quick-search' },
];

let backend;
let NextRequest;
let olderBackend = false; // the backend before the emails were hidden: takes no login, always sends them
let refuseAllTokens = false;

before(async () => {
    backend = await startFakeBackend({
        extra(req) {
            const answer = ANSWERS[req.url.split('?')[0]];
            if (!answer) return undefined;
            if (olderBackend) return [200, answer(EMAIL)];
            const { authorization } = req.headers;
            if (!authorization) return [200, answer()];
            const good = !refuseAllTokens && backend.isIssued(authorization.replace(/^Bearer /, ''));
            return good ? [200, answer(EMAIL)] : [403, { message: 'token expired' }];
        },
    });
    process.env.BACKEND_URL = backend.url;
    ({ NextRequest } = await import('next/server'));
});
after(() => backend.close());
beforeEach(() => {
    olderBackend = false;
    refuseAllTokens = false;
    backend.calls.length = 0;
});

async function call(route, cookies = {}) {
    const { GET, POST } = await import(`../src/app/api/${route.file}/route.js`);
    const cookie = Object.entries(cookies).map(([name, value]) => `${name}=${value}`).join('; ');
    const request = new NextRequest(`http://localhost:4000${route.url}`, {
        method: route.body ? 'POST' : 'GET',
        headers: cookie ? { cookie } : {},
        ...(route.body && { body: JSON.stringify(route.body) }),
    });
    const res = await (route.body ? POST : GET)(request, { params: Promise.resolve({ id: '1' }) });
    return { status: res.status, json: await res.json(), cookies: res.cookies, cacheControl: res.headers.get('cache-control') };
}

for (const route of ROUTES) {
    const withEmail = ANSWERS[route.backend](EMAIL);
    const asGuest = ANSWERS[route.backend]();

    describe(route.name, () => {
        const answers = (res, expected) => {
            assert.equal(res.status, 200);
            assert.deepEqual(res.json, expected);
            assert.match(res.cacheControl ?? '', /no-store/, 'the answer depends on who asks, so nothing may keep it');
        };

        test('a guest gets the guest version, in one request', async () => {
            const res = await call(route);
            answers(res, asGuest);
            assert.equal(backend.calls.length, 1);
            assert.deepEqual(res.cookies.getAll(), []);
        });

        for (const [role, cookie] of [['student', 'accessToken'], ['teacher', 'accessToken'], ['admin', 'adminToken']]) {
            test(`a signed-in ${role} gets the email, in one request`, async () => {
                answers(await call(route, { [cookie]: backend.issue(role) }), withEmail);
                assert.equal(backend.calls.length, 1);
            });
        }

        test('an expired access token is renewed and the email comes', async () => {
            const res = await call(route, { accessToken: fakeJwt('student'), refreshToken: 'refresh-student' });
            answers(res, withEmail);
            assert.ok(backend.isIssued(res.cookies.get('accessToken')?.value), 'the browser gets the new token');
        });

        test('so is one the browser has already dropped, under the cookie its role calls for', async () => {
            const res = await call(route, { refreshToken: 'refresh-admin' });
            answers(res, withEmail);
            assert.ok(backend.isIssued(res.cookies.get('adminToken')?.value));
        });

        for (const [what, cookies] of [
            ['expired, nothing to renew it with', { accessToken: fakeJwt('student') }],
            ['expired, refresh token revoked', { accessToken: fakeJwt('student'), refreshToken: 'refresh-revoked' }],
            ['only a revoked refresh token', { refreshToken: 'refresh-revoked' }],
            ['garbage cookies', { accessToken: 'gar%0Abage%E2%82%AC', refreshToken: '%E2%82%AC%0A' }],
        ]) {
            test(`a dead session gets the guest version: ${what}`, async () => {
                answers(await call(route, cookies), asGuest);
            });
        }

        test('so does one whose renewed token is refused too', async () => {
            refuseAllTokens = true;
            answers(await call(route, { accessToken: fakeJwt('student'), refreshToken: 'refresh-student' }), asGuest);
        });

        test('works with a backend that does not look at the login yet', async () => {
            olderBackend = true;
            answers(await call(route, { accessToken: fakeJwt('student') }), withEmail);
            answers(await call(route), withEmail);
        });
    });
}

test('a refused token is not written to the server log', async () => {
    const lines = [];
    const { error } = console;
    console.error = (...args) => lines.push(args.map((a) => (a instanceof Error ? JSON.stringify({ ...a }) : JSON.stringify(a))).join(' '));
    const token = fakeJwt('student');
    try {
        for (const route of ROUTES) await call(route, { accessToken: token });
    } finally {
        console.error = error;
    }
    assert.doesNotMatch(lines.join('\n'), new RegExp(token.replaceAll('.', '\\.')));
});
