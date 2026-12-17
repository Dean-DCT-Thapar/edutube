// The Next proxies for watch history and "my courses": what reaches the backend, and that the
// backend's status comes back unchanged (the client refreshes the session only on a 401).
import './helpers/register.mjs';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startFakeBackend } from './helpers/fakeBackend.mjs';

let backend;
let NextRequest;
let routes;
const bodies = [];
let answer = null; // [status, json] for the next backend request, or null for 200 { ok: true }

before(async () => {
    backend = await startFakeBackend({
        extra: (req, body) => {
            if (req.url.startsWith('/api/auth') || req.url === '/verify-auth') return undefined;
            bodies.push({ method: req.method, url: req.url, auth: req.headers.authorization, body });
            const reply = answer ?? [200, { ok: true }];
            answer = null;
            return reply;
        },
    });
    process.env.BACKEND_URL = backend.url;
    ({ NextRequest } = await import('next/server'));
    routes = {
        watch: await import('../src/app/api/watch-history/route.js'),
        progress: await import('../src/app/api/watch-history/progress/route.js'),
        recent: await import('../src/app/api/watch-history/recent/route.js'),
        videoProgress: await import('../src/app/api/watch-history/getVideoProgress/[lectureId]/route.js'),
        myCourses: await import('../src/app/api/my-courses/route.js'),
        continueWatching: await import('../src/app/api/my-courses/continue/route.js'),
        newLectures: await import('../src/app/api/my-courses/new-lectures/route.js'),
        courseProgress: await import('../src/app/api/my-courses/[instanceId]/progress/route.js'),
        courseResume: await import('../src/app/api/my-courses/[instanceId]/resume/route.js'),
    };
});
after(() => backend.close());

const req = (path, { method = 'GET', json, cookie = 'accessToken=student-token' } = {}) => new NextRequest(`http://localhost:4000${path}`, {
    method,
    headers: { ...(cookie ? { cookie } : {}), ...(json ? { 'content-type': 'application/json' } : {}) },
    ...(json ? { body: JSON.stringify(json) } : {}),
});
const params = (value) => ({ params: Promise.resolve(value) });
const lastCall = () => bodies[bodies.length - 1];

const SAVE = { lecture_id: 7, progress: 40, current_time: 241, duration: 600 };

test('POST /api/watch-history forwards current_time, duration and restart', async () => {
    const response = await routes.watch.POST(req('/api/watch-history', { method: 'POST', json: { ...SAVE, restart: true, junk: 'x' } }));
    assert.equal(response.status, 200);
    const call = lastCall();
    assert.equal(call.method, 'POST');
    assert.match(call.url, /\/watch-history$/);
    assert.equal(call.auth, 'Bearer student-token');
    assert.deepEqual(call.body, { ...SAVE, restart: true });
});

test('POST /api/watch-history/progress forwards current_time and duration too (POST and PUT)', async () => {
    for (const method of ['POST', 'PUT']) {
        const response = await routes.progress[method](req('/api/watch-history/progress', { method, json: SAVE }));
        assert.equal(response.status, 200);
        assert.deepEqual(lastCall().body, SAVE);
    }
});

test('an admin session uses adminToken', async () => {
    await routes.watch.POST(req('/api/watch-history', { method: 'POST', json: SAVE, cookie: 'adminToken=admin-token; accessToken=other' }));
    assert.equal(lastCall().auth, 'Bearer admin-token');
});

test('no session: 401 without calling the backend', async () => {
    const before = bodies.length;
    const response = await routes.watch.POST(req('/api/watch-history', { method: 'POST', json: SAVE, cookie: null }));
    assert.equal(response.status, 401);
    assert.equal(bodies.length, before);
});

test('a backend 401 comes back as 401 (so the client refreshes and retries)', async () => {
    answer = [401, { message: 'token expired' }];
    const response = await routes.watch.POST(req('/api/watch-history', { method: 'POST', json: SAVE }));
    assert.equal(response.status, 401);
    assert.equal((await response.json()).message, 'token expired');
});

test('backend 400, 403 and 404 pass through on every proxy', async () => {
    const calls = [
        () => routes.watch.POST(req('/api/watch-history', { method: 'POST', json: SAVE })),
        () => routes.watch.GET(req('/api/watch-history')),
        () => routes.progress.POST(req('/api/watch-history/progress', { method: 'POST', json: SAVE })),
        () => routes.recent.GET(req('/api/watch-history/recent?limit=5')),
        () => routes.videoProgress.GET(req('/api/watch-history/getVideoProgress/7'), params({ lectureId: '7' })),
        () => routes.myCourses.GET(req('/api/my-courses')),
        () => routes.continueWatching.GET(req('/api/my-courses/continue?limit=8')),
        () => routes.newLectures.GET(req('/api/my-courses/new-lectures?limit=12')),
        () => routes.courseProgress.GET(req('/api/my-courses/3/progress'), params({ instanceId: '3' })),
        () => routes.courseResume.GET(req('/api/my-courses/3/resume'), params({ instanceId: '3' })),
    ];
    for (const status of [400, 403, 404]) {
        for (const call of calls) {
            answer = [status, { message: `backend said ${status}` }];
            const response = await call();
            assert.equal(response.status, status, `${lastCall().method} ${lastCall().url}`);
        }
    }
});

test('the backend unreachable is a 502', async () => {
    const saved = process.env.BACKEND_URL;
    const closed = await startFakeBackend();
    await closed.close();
    // The proxies read the backend address per request.
    process.env.BACKEND_URL = closed.url;
    try {
        const response = await routes.watch.POST(req('/api/watch-history', { method: 'POST', json: SAVE }));
        assert.equal(response.status, 502);
    } finally {
        process.env.BACKEND_URL = saved;
    }
});

test('the new my-courses proxies reach the backend endpoints, with the query', async () => {
    const cases = [
        [() => routes.myCourses.GET(req('/api/my-courses')), '/api/my-courses'],
        [() => routes.continueWatching.GET(req('/api/my-courses/continue?limit=8')), '/api/my-courses/continue?limit=8'],
        [() => routes.newLectures.GET(req('/api/my-courses/new-lectures?limit=12')), '/api/my-courses/new-lectures?limit=12'],
        [() => routes.courseProgress.GET(req('/api/my-courses/3/progress'), params({ instanceId: '3' })), '/api/my-courses/3/progress'],
        [() => routes.courseResume.GET(req('/api/my-courses/3/resume'), params({ instanceId: '3' })), '/api/my-courses/3/resume'],
        [() => routes.recent.GET(req('/api/watch-history/recent?limit=5')), '/watch-history/recent?limit=5'],
        [() => routes.videoProgress.GET(req('/api/watch-history/getVideoProgress/7'), params({ lectureId: '7' })), '/getVideoProgress/7'],
    ];
    for (const [call, url] of cases) {
        answer = [200, { state: 'resume', current_time: 90 }];
        const response = await call();
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), { state: 'resume', current_time: 90 });
        assert.equal(lastCall().url, url);
        assert.equal(lastCall().auth, 'Bearer student-token');
    }
});

test('an id with slashes cannot reach another backend path', async () => {
    await routes.courseResume.GET(req('/api/my-courses/x/resume'), params({ instanceId: '../../admin' }));
    assert.equal(lastCall().url, '/api/my-courses/..%2F..%2Fadmin/resume');
});
