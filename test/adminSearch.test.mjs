// The admin search: what it finds and where each result leads (shell/adminSearch.js), its
// shortcuts (shell/keys.js), and the Next route in front of the backend's GET /api/admin/search.
import './helpers/register.mjs';
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { startFakeBackend } from './helpers/fakeBackend.mjs';
import { ADMIN_NAV } from '../src/app/component/shell/nav.js';
import { isCommandK, isSlash } from '../src/app/component/shell/keys.js';
import {
    KEEP_MS, createAdminSearch, markParts, matchPages, moveKey, needsFullLoad, resultGroups,
} from '../src/app/component/shell/adminSearch.js';

const ANSWER = {
    q: 'al',
    users: [
        { id: 2, name: 'Alice Example', email: 'alice@example.com', role: 'teacher' },
        { id: 3, name: 'Bo Sample', email: 'al.bo@example.com', role: 'student' },
    ],
    course_templates: [{ id: 5, course_code: 'CS1', name: 'Algorithms' }],
    course_instances: [
        { id: 7, instance_name: 'Morning', course_code: 'CS1', course_name: 'Algorithms', teacher_name: 'Alice Example', is_active: true },
        { id: 8, instance_name: null, course_code: 'MA1', course_name: 'Calculus', teacher_name: 'Alice Example', is_active: false },
    ],
    lectures: [{ id: 11, title: 'Algebra recap', course_instance_id: 7, course_code: 'CS1', course_name: 'Algorithms' }],
};
const group = (groups, name) => groups.find((g) => g.name === name)?.items;

// ---------- Pages ----------

test('an empty query lists every page of the admin nav, Monitoring too', () => {
    const pages = matchPages('  ');
    assert.deepEqual(pages.map((p) => p.href), ADMIN_NAV.groups.flat().map((p) => p.href));
    assert.ok(pages.some((p) => p.title === 'Monitoring'));
});

test('pages match on any part of their name, in any case', () => {
    assert.deepEqual(matchPages('COURSE').map((p) => p.href), ['/admin-dashboard/course-templates', '/admin-dashboard/course-requests']);
    assert.deepEqual(matchPages(' user ').map((p) => p.title), ['Users']);
    assert.deepEqual(matchPages('zzz'), []);
});

// ---------- Results ----------

test('every kind of result leads to an admin page', () => {
    const groups = resultGroups('al', ANSWER);
    assert.deepEqual(groups.map((g) => g.name), ['Pages', 'Users', 'Courses', 'Course instances', 'Lectures']);
    const hrefs = (name) => group(groups, name).map((item) => item.href);
    assert.deepEqual(hrefs('Users'), ['/admin-dashboard/users?user=2', '/admin-dashboard/users?user=3']);
    assert.deepEqual(hrefs('Courses'), ['/admin-dashboard/course-instances?template=5']);
    assert.deepEqual(hrefs('Course instances'), ['/admin-dashboard/course-instances/7/chapters', '/admin-dashboard/course-instances/8/chapters']);
    assert.deepEqual(hrefs('Lectures'), ['/admin-dashboard/course-instances/7/lectures']);
});

test('a row says who or what it is', () => {
    const groups = resultGroups('al', ANSWER);
    assert.equal(group(groups, 'Users')[0].sub, 'Teacher · alice@example.com');
    assert.equal(group(groups, 'Course instances')[0].title, 'Algorithms · Morning');
    assert.equal(group(groups, 'Course instances')[1].title, 'Calculus');
    assert.equal(group(groups, 'Course instances')[1].sub, 'MA1 · Alice Example · not active');
});

test('under two letters only pages show, whatever was found before', () => {
    assert.deepEqual(resultGroups('a', ANSWER).map((g) => g.name), ['Pages']);
    assert.deepEqual(resultGroups('', ANSWER).map((g) => g.name), ['Pages']);
});

test('while the next answer loads, the last one narrows to what still matches', () => {
    const groups = resultGroups('alice', ANSWER);
    assert.deepEqual(groups.map((g) => g.name), ['Users', 'Course instances']);
    assert.deepEqual(group(groups, 'Users').map((u) => u.title), ['Alice Example']);
    assert.deepEqual(resultGroups('nobody', ANSWER), []);
});

test('the matched part of a text', () => {
    assert.deepEqual(markParts('Alice Example', 'EX'), ['Alice ', 'Ex', 'ample']);
    assert.deepEqual(markParts('Alice', 'zz'), ['Alice', '', '']);
    assert.deepEqual(markParts('Alice', ''), ['Alice', '', '']);
});

test('arrow keys go round at the ends, and start from the first row', () => {
    const items = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
    assert.equal(moveKey(items, 'a', 1), 'b');
    assert.equal(moveKey(items, 'c', 1), 'a');
    assert.equal(moveKey(items, 'a', -1), 'c');
    assert.equal(moveKey(items, 'gone', 1), 'b');
    assert.equal(moveKey([], 'a', 1), null);
});

test('a course page opened from itself with another query needs a full load', () => {
    const lectures = '/admin-dashboard/course-instances/7/lectures';
    assert.equal(needsFullLoad(lectures, `${lectures}?chapterId=2`), true);
    assert.equal(needsFullLoad('/admin-dashboard/course-instances', '/admin-dashboard/course-instances?template=5'), true);
    assert.equal(needsFullLoad('/admin-dashboard/course-instances/8/lectures', `${lectures}?chapterId=2`), false);
    assert.equal(needsFullLoad('/admin-dashboard/users', '/admin-dashboard/users?user=2'), false);
    assert.equal(needsFullLoad(lectures, lectures), false);
});

// ---------- Shortcuts ----------

const press = (key, extra = {}) => ({ key, target: { tagName: 'BODY' }, ...extra });

test('"/" is a shortcut only outside a field', () => {
    assert.equal(isSlash(press('/')), true);
    for (const target of [{ tagName: 'INPUT' }, { tagName: 'TEXTAREA' }, { tagName: 'SELECT' }, { tagName: 'DIV', isContentEditable: true }]) {
        assert.equal(isSlash(press('/', { target })), false);
    }
    assert.equal(isSlash(press('/', { ctrlKey: true })), false);
    assert.equal(isSlash(press('a')), false);
});

test('Ctrl+K and Cmd+K, with caps lock too', () => {
    assert.equal(isCommandK(press('k', { ctrlKey: true })), true);
    assert.equal(isCommandK(press('K', { metaKey: true })), true);
    assert.equal(isCommandK(press('k', { ctrlKey: true, target: { tagName: 'INPUT' } })), true);
    assert.equal(isCommandK(press('k')), false);
    assert.equal(isCommandK(press('K', { ctrlKey: true, shiftKey: true })), false);
});

// ---------- Requests ----------

/** A search over scripted answers ([status, body] in turn, the last one repeating). */
function searchWith(answers, { refresh = async () => true } = {}) {
    const urls = [];
    let clock = 0;
    let refreshes = 0;
    const search = createAdminSearch({
        fetch: async (url, { signal } = {}) => {
            urls.push(url);
            const [status, body] = answers.length > 1 ? answers.shift() : answers[0];
            await null;
            signal?.throwIfAborted();
            return new Response(JSON.stringify(body), { status });
        },
        refresh: () => {
            refreshes += 1;
            return refresh();
        },
        now: () => clock,
    });
    return { ...search, urls, wait: (ms) => { clock += ms; }, refreshes: () => refreshes };
}

test('an answer is kept for a minute', async () => {
    const s = searchWith([[200, ANSWER]]);
    assert.equal(s.peek('al'), null);
    assert.deepEqual(await s.search(' Al '), ANSWER);
    assert.deepEqual(await s.search('al'), ANSWER);
    assert.deepEqual(s.peek('AL'), ANSWER);
    assert.deepEqual(s.urls, ['/api/admin/search?q=Al']);
    s.wait(KEEP_MS);
    assert.equal(s.peek('al'), null);
    await s.search('al');
    assert.equal(s.urls.length, 2);
});

test('the query is encoded', async () => {
    const s = searchWith([[200, ANSWER]]);
    await s.search('a&b=c d');
    assert.deepEqual(s.urls, ['/api/admin/search?q=a%26b%3Dc%20d']);
});

test('failures say which kind they are, and are not kept', async () => {
    const kind = (status) => searchWith([[status, {}]]).search('al').then(() => 'none', (error) => error.kind);
    assert.equal(await kind(429), 'limited');
    assert.equal(await kind(500), 'failed');
    assert.equal(await kind(502), 'failed');
    assert.equal(await kind(403), 'signed-out');
    const s = searchWith([[500, {}], [200, ANSWER]]);
    await assert.rejects(s.search('al'));
    assert.deepEqual(await s.search('al'), ANSWER);
});

test('no network is a failure like any other', async () => {
    const s = createAdminSearch({ fetch: async () => { throw new TypeError('no network'); }, refresh: async () => true });
    await assert.rejects(s.search('al'), { kind: 'failed' });
});

test('an expired login is renewed once and the search goes again', async () => {
    const s = searchWith([[401, {}], [200, ANSWER]]);
    assert.deepEqual(await s.search('al'), ANSWER);
    assert.equal(s.refreshes(), 1);
    const refused = searchWith([[401, {}]], { refresh: async () => { throw new Error('no session'); } });
    await assert.rejects(refused.search('al'), { kind: 'signed-out' });
    assert.equal(refused.urls.length, 1);
});

test('an aborted search rejects as aborted and keeps nothing', async () => {
    const s = searchWith([[200, ANSWER]]);
    const controller = new AbortController();
    const pending = s.search('al', controller.signal);
    controller.abort();
    await assert.rejects(pending, { name: 'AbortError' });
    assert.equal(s.peek('al'), null);
});

test('a lecture opens on its chapter, or on its course\'s lectures when that is unknown', async () => {
    const lecture = group(resultGroups('al', ANSWER), 'Lectures')[0];
    const found = searchWith([[200, { lectures: [{ id: 10, chapter_id: 3 }, { id: 11, chapter_id: 4 }] }]]);
    assert.equal(await found.hrefFor(lecture), '/admin-dashboard/course-instances/7/lectures?chapterId=4');
    assert.deepEqual(found.urls, ['/api/admin/course-instances/7/lectures?limit=1000']);
    for (const answer of [[200, { lectures: [] }], [500, {}]]) {
        assert.equal(await searchWith([answer]).hrefFor(lecture), '/admin-dashboard/course-instances/7/lectures');
    }
    const person = searchWith([[500, {}]]);
    assert.equal(await person.hrefFor({ href: '/admin-dashboard/users?user=2' }), '/admin-dashboard/users?user=2');
    assert.deepEqual(person.urls, []);
});

// ---------- The Next route ----------

let backend;
let NextRequest;
let GET;
const asked = [];
let answer;

before(async () => {
    backend = await startFakeBackend({
        extra: (req, body, res) => {
            const url = new URL(req.url, 'http://backend');
            if (url.pathname !== '/api/admin/search') return undefined;
            asked.push({ q: url.searchParams.get('q'), auth: req.headers.authorization, cookie: req.headers.cookie });
            const [status, json, headers] = answer;
            for (const [name, value] of Object.entries(headers ?? {})) res.setHeader(name, value);
            return [status, json];
        },
    });
    process.env.BACKEND_URL = backend.url;
    ({ NextRequest } = await import('next/server'));
    ({ GET } = await import('../src/app/api/admin/search/route.js'));
});
after(() => backend.close());
beforeEach(() => { asked.length = 0; answer = [200, ANSWER]; });

const get = (query, cookie) => GET(new NextRequest(`http://localhost:4000/api/admin/search${query}`, { headers: cookie ? { cookie } : {} }));

test('an admin\'s search goes on with their login, and the answer comes back unchanged', async () => {
    const response = await get('?q=a%26b%20c', 'adminToken=admin-token; refreshToken=refresh-admin');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), ANSWER);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(asked, [{ q: 'a&b c', auth: 'Bearer admin-token', cookie: undefined }]);
});

test('without an admin login the backend is not asked', async () => {
    for (const cookie of [null, 'accessToken=teacher-token', 'accessToken=student-token']) {
        assert.equal((await get('?q=al', cookie)).status, 401);
    }
    assert.deepEqual(asked, []);
});

test('the backend\'s refusals come back as they are', async () => {
    for (const [status, message] of [[400, 'q must be 2 to 100 characters'], [401, 'token not found'], [403, 'Admin access required']]) {
        answer = [status, { message }];
        const response = await get('?q=a', 'adminToken=t');
        assert.equal(response.status, status);
        assert.deepEqual(await response.json(), { message });
    }
});

test('a 429 keeps its Retry-After', async () => {
    answer = [429, { message: 'Too many searches; try again in a minute' }, { 'Retry-After': '60' }];
    const response = await get('?q=al', 'adminToken=t');
    assert.equal(response.status, 429);
    assert.equal(response.headers.get('retry-after'), '60');
});

test('an unreachable backend is a 502', async () => {
    const url = process.env.BACKEND_URL;
    process.env.BACKEND_URL = 'http://127.0.0.1:1';
    try {
        assert.equal((await get('?q=al', 'adminToken=t')).status, 502);
    } finally {
        process.env.BACKEND_URL = url;
    }
});
