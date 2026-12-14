// F7 and §1.4: src/middleware.js guards the signed-in pages on the server.
// No session -> /login?next=<page>; wrong role -> that role's landing page.
import './helpers/register.mjs';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startFakeBackend } from './helpers/fakeBackend.mjs';

let backend;
let middleware;
let config;
let NextRequest;
let guardTarget;
let pageRule;

before(async () => {
    backend = await startFakeBackend();
    process.env.BACKEND_URL = backend.url;
    ({ NextRequest } = await import('next/server'));
    ({ middleware, config } = await import('../src/middleware.js'));
    ({ guardTarget, pageRule } = await import('../src/utils/pageGuard.js'));
});
after(() => backend.close());

/** Runs the middleware for `path` with the given cookies; returns where it sends the browser. */
async function visit(path, cookies = {}) {
    const cookie = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
    const response = await middleware(new NextRequest(`http://localhost:4000${path}`, {
        headers: cookie ? { cookie } : {},
    }));
    const location = response.headers.get('location');
    const set = Object.fromEntries(response.cookies.getAll().map((c) => [c.name, c.value]));
    if (!location) {
        assert.equal(response.headers.get('x-middleware-next'), '1', `${path}: passes through`);
        return { to: null, set };
    }
    assert.equal(response.status, 307);
    const url = new URL(location);
    assert.equal(url.origin, 'http://localhost:4000', 'stays on this site');
    return { to: url.pathname + url.search, set };
}

const signedIn = (role) => ({ [role === 'admin' ? 'adminToken' : 'accessToken']: backend.issue(role) });

test('guest, student and teacher on /admin-dashboard/users are sent away; admin gets in', async () => {
    assert.equal((await visit('/admin-dashboard/users')).to, '/login?next=%2Fadmin-dashboard%2Fusers');
    assert.equal((await visit('/admin-dashboard/users', signedIn('student'))).to, '/dashboard');
    assert.equal((await visit('/admin-dashboard/users', signedIn('teacher'))).to, '/teacher-dashboard');
    assert.equal((await visit('/admin-dashboard/users', signedIn('admin'))).to, null);
});

test('guest on /dashboard goes to /login?next=/dashboard', async () => {
    assert.equal((await visit('/dashboard')).to, '/login?next=%2Fdashboard');
});

test('the login link keeps the query, so shared links survive sign-in', async () => {
    assert.equal(
        (await visit('/teacher-dashboard/instances/4?tab=lectures')).to,
        '/login?next=%2Fteacher-dashboard%2Finstances%2F4%3Ftab%3Dlectures'
    );
});

test('each role reaches its own pages and is sent home from the others', async () => {
    const cases = [
        ['student', '/dashboard', null], ['student', '/profile', null], ['student', '/watchHistory', null],
        ['student', '/teacher-dashboard', '/dashboard'], ['student', '/admin-dashboard', '/dashboard'],
        ['teacher', '/teacher-dashboard/instances/4', null], ['teacher', '/watchHistory', null],
        ['teacher', '/dashboard', '/teacher-dashboard'], ['teacher', '/profile', '/teacher-dashboard'],
        ['admin', '/admin-dashboard', null], ['admin', '/admin-dashboard/course-instances/1/lectures', null],
        ['admin', '/dashboard', '/admin-dashboard'], ['admin', '/teacher-dashboard', '/admin-dashboard'],
    ];
    for (const [role, path, to] of cases) {
        assert.equal((await visit(path, signedIn(role))).to, to, `${role} on ${path}`);
    }
});

test('an expired or forged access cookie counts as no session', async () => {
    assert.equal((await visit('/admin-dashboard', { adminToken: 'forged' })).to, '/login?next=%2Fadmin-dashboard');
    // The cookie name proves nothing: a student token under adminToken is still a student.
    assert.equal((await visit('/admin-dashboard', { adminToken: backend.issue('student') })).to, '/dashboard');
});

test('admin whose adminToken expired is let in and gets a new adminToken (F1)', async () => {
    const { to, set } = await visit('/admin-dashboard/users', { refreshToken: 'refresh-admin', adminToken: 'expired' });
    assert.equal(to, null);
    assert.ok(set.adminToken, 'sets adminToken');
    assert.ok(!set.accessToken, 'does not set accessToken');
    const res = await fetch(`${backend.url}/verify-auth`, { headers: { Authorization: `Bearer ${set.adminToken}` } });
    assert.equal((await res.json()).role, 'admin');
});

test('student with only a refresh token is let in with a new accessToken; a revoked one goes to sign in', async () => {
    const { to, set } = await visit('/dashboard', { refreshToken: 'refresh-student' });
    assert.equal(to, null);
    assert.ok(set.accessToken);
    assert.equal((await visit('/dashboard', { refreshToken: 'refresh-revoked' })).to, '/login?next=%2Fdashboard');
});

test('if the backend cannot answer, the page loads and decides for itself', async () => {
    const saved = process.env.BACKEND_URL;
    process.env.BACKEND_URL = 'http://127.0.0.1:9'; // nothing listens on the discard port
    try {
        assert.equal((await visit('/admin-dashboard', signedIn('student'))).to, null);
    } finally {
        process.env.BACKEND_URL = saved;
    }
});

test('public pages are not guarded', () => {
    for (const path of ['/', '/login', '/browse', '/course_page/1', '/course-overview/1', '/teacher/1', '/teachers', '/dashboards', '/profiles']) {
        assert.equal(pageRule(path), null, path);
        assert.equal(guardTarget(path, '', null), null, path);
    }
});

test('the middleware matcher covers every guarded page', () => {
    const prefixes = config.matcher.map((m) => m.replace('/:path*', ''));
    for (const prefix of prefixes) assert.ok(pageRule(prefix), prefix);
    for (const path of ['/dashboard', '/profile', '/watchHistory', '/teacher-dashboard', '/admin-dashboard']) {
        assert.ok(prefixes.includes(path), path);
    }
});

test('an unknown role goes to a public page, never a loop', () => {
    assert.equal(guardTarget('/dashboard', '', 'janitor'), '/browse');
});
