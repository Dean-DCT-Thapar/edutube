// POST /api/analytics/events, the Next route in front of the backend's: who the batch is sent as,
// and that nothing else about the visitor goes along.
import './helpers/register.mjs';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { startFakeBackend } from './helpers/fakeBackend.mjs';

let backend;
let NextRequest;
let POST;
const batches = []; // { headers, body } per batch the backend got
let answers = []; // [status, json, headers] in turn, else 204

before(async () => {
    backend = await startFakeBackend({
        extra: (req, body, res) => {
            if (req.url !== '/api/analytics/events') return undefined;
            batches.push({ method: req.method, headers: req.headers, body });
            const [status, json, headers] = answers.shift() ?? [204];
            for (const [name, value] of Object.entries(headers ?? {})) res.setHeader(name, value);
            return [status, json];
        },
    });
    process.env.BACKEND_URL = backend.url;
    ({ NextRequest } = await import('next/server'));
    ({ POST } = await import('../src/app/api/analytics/events/route.js'));
});
after(() => backend.close());
beforeEach(() => { batches.length = 0; backend.calls.length = 0; answers = []; });

const BATCH = { session_id: '3f0c1c1e-6f0a-4f53-9a55-0d6f5f0f7b1a', events: [{ t: 1, kind: 'page_view', route: '/', device: 'phone' }] };
const send = (cookie, headers = {}) => POST(new NextRequest('http://localhost:4000/api/analytics/events', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers },
    body: JSON.stringify(BATCH),
}));
const auth = () => batches.map((b) => b.headers.authorization);

test('a signed-in batch goes on with the token as Bearer, unchanged', async () => {
    const response = await send('accessToken=student-token');
    assert.equal(response.status, 204);
    assert.equal(await response.text(), '');
    assert.deepEqual(batches[0].body, BATCH);
    assert.deepEqual(auth(), ['Bearer student-token']);
});

test('an admin goes as the admin', async () => {
    await send('adminToken=admin-token; accessToken=other');
    assert.deepEqual(auth(), ['Bearer admin-token']);
});

test('a guest goes without a token', async () => {
    assert.equal((await send(null)).status, 204);
    assert.deepEqual(auth(), [undefined]);
});

test('no cookie, address, browser string or page address reaches the backend', async () => {
    await send('accessToken=student-token; refreshToken=refresh-student; theme=dark', {
        'x-forwarded-for': '203.0.113.9',
        'x-real-ip': '203.0.113.9',
        forwarded: 'for=203.0.113.9',
        'user-agent': 'A browser',
        referer: 'http://localhost:4000/course_page/12?lecture=1',
        origin: 'http://localhost:4000',
    });
    const { headers } = batches[0];
    for (const name of ['cookie', 'x-forwarded-for', 'x-real-ip', 'forwarded', 'referer', 'origin']) {
        assert.equal(headers[name], undefined, name);
    }
    const all = JSON.stringify(headers);
    for (const value of ['203.0.113.9', 'A browser', 'refresh-student', 'course_page']) assert.ok(!all.includes(value), value);
});

test('an access token that ran out is renewed for the batch, so a student is not taken for a guest', async () => {
    const response = await send('refreshToken=refresh-student');
    assert.equal(response.status, 204);
    assert.equal(batches.length, 1);
    assert.match(auth()[0], /^Bearer .+\..+\..+/);
    assert.equal(response.headers.get('set-cookie'), null, 'a batch never signs anyone in: it could finish after a logout');
});

test('a token the backend refuses is renewed once and the batch sent again', async () => {
    for (const status of [401, 403]) {
        batches.length = 0;
        answers = [[status, { message: 'token expired' }]];
        assert.equal((await send('accessToken=old; refreshToken=refresh-student')).status, 204);
        assert.equal(batches.length, 2);
        assert.notEqual(auth()[1], 'Bearer old');
    }
});

test('a session that is over is a guest', async () => {
    assert.equal((await send('refreshToken=refresh-revoked')).status, 204);
    assert.deepEqual(auth(), [undefined]);
});

test('429 comes back with its Retry-After, 400 with its message', async () => {
    answers = [[429, { message: 'Too many batches' }, { 'Retry-After': '60' }], [400, { message: 'events[0]: bad' }]];
    const limited = await send('accessToken=t');
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get('retry-after'), '60');
    const refused = await send('accessToken=t');
    assert.equal(refused.status, 400);
    assert.equal((await refused.json()).message, 'events[0]: bad');
});

test('the backend unreachable is a 502', async () => {
    const saved = process.env.BACKEND_URL;
    const closed = await startFakeBackend();
    await closed.close();
    process.env.BACKEND_URL = closed.url;
    try {
        assert.equal((await send('accessToken=t')).status, 502);
        assert.equal((await send('refreshToken=refresh-student')).status, 502, 'not known who: not sent as a guest');
    } finally {
        process.env.BACKEND_URL = saved;
    }
});
