// F5: a guest's search on Browse used to fail ("Search failed"): the 401 from the signed-in
// search was never recognised, and its fallback sent a GET to a backend route that only takes
// POST. /api/search is now the public POST search with the same body and result.
import './helpers/register.mjs';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startFakeBackend } from './helpers/fakeBackend.mjs';
import { searchBody, needsPublicSearch, withoutEmails } from '../src/utils/searchRequest.js';

const RESULT = { teachers: [], courses: [], lectures: [{ id: 3, lecture_title: 'Loops' }], totalCount: 1, hasMore: false, page: 1, limit: 12 };

let backend;
let received;
let POST;
let NextRequest;

before(async () => {
    backend = await startFakeBackend({
        extra(req, body) {
            if (req.url !== '/search') return undefined;
            if (req.method !== 'POST') return [404, { message: 'Cannot GET /search' }];
            received = { body, authorization: req.headers.authorization };
            if (body?.query === 'explode') return [500, { message: 'db down at 10.0.0.5' }];
            if (body?.query === 'bad') return [400, { message: 'Query too long' }];
            return [200, RESULT];
        },
    });
    process.env.BACKEND_URL = backend.url;
    ({ NextRequest } = await import('next/server'));
    ({ POST } = await import('../src/app/api/search/route.js'));
});
after(() => backend.close());

const search = (body, raw) => POST(new NextRequest('http://localhost:4000/api/search', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: raw ?? JSON.stringify(body),
}));

test('a guest search reaches the backend as a POST with the Browse body, and returns its result', async () => {
    const body = { query: 'Loops', type: 'all', page: 1, limit: 12, filters: { courseCode: '' }, sortBy: 'relevance', sortOrder: 'desc' };
    const res = await search(body);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), RESULT);
    assert.deepEqual(received.body, body);
    assert.equal(received.authorization, undefined, 'no session is sent');
});

test('only the search fields are forwarded', async () => {
    await search({ query: 'Loops', role: 'admin', userId: 1 });
    assert.deepEqual(received.body, { query: 'Loops' });
    assert.deepEqual(searchBody(null), {});
});

test('backend refusals pass through; failures are 502 without the backend error text', async () => {
    const bad = await search({ query: 'bad' });
    assert.equal(bad.status, 400);
    assert.equal((await bad.json()).message, 'Query too long');
    const down = await search({ query: 'explode' });
    assert.equal(down.status, 502);
    assert.doesNotMatch(JSON.stringify(await down.json()), /10\.0\.0\.5|db down/);
});

test('a body that is not JSON is a 400', async () => {
    assert.equal((await search(undefined, '{not json')).status, 400);
});

test('Browse falls back to the public search on 401/403, as the frontend client reports them', () => {
    // frontendApiClient errors carry `status`, not axios's `response.status`.
    assert.equal(needsPublicSearch(Object.assign(new Error('Authentication required'), { status: 401 })), true);
    assert.equal(needsPublicSearch({ status: 403 }), true);
    assert.equal(needsPublicSearch({ response: { status: 401 } }), true);
    assert.equal(needsPublicSearch({ status: 500 }), false);
    assert.equal(needsPublicSearch(new Error('Request timeout - please try again')), false);
});

test('results kept from before signing out lose the teachers\' emails and nothing else', () => {
    const kept = { ...RESULT, teachers: [{ id: 1, name: 'Alice', email: 'alice@example.com', course_count: 2 }] };
    assert.deepEqual(withoutEmails(kept), { ...RESULT, teachers: [{ id: 1, name: 'Alice', course_count: 2 }] });
    assert.equal(kept.teachers[0].email, 'alice@example.com', 'the original is untouched');
});
