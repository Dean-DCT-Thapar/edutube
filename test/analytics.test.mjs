// The visit recorder (src/lib/analytics.js): what it sends, when, and what it does with each
// answer. Pure: a fake clock, storage and sender, no browser. The backend refuses a whole batch
// for one bad event, so the shape of every event is checked here too.
import './helpers/register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
    BACKOFF_MS,
    FLUSH_MS,
    HEARTBEAT_MS,
    MAX_BYTES,
    MAX_EVENTS,
    MAX_QUEUE,
    ROUTES,
    createLectureTracker,
    createRecorder,
    deviceKind,
    entryKind,
    routePlace,
} from '../src/lib/analytics.js';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const settled = () => new Promise((resolve) => setImmediate(resolve));

function fakeStorage(items = {}) {
    return {
        items,
        getItem: (key) => (key in items ? items[key] : null),
        setItem: (key, value) => { items[key] = String(value); },
    };
}

/** A recorder on a fake clock. `answers` are used up in turn; after that every batch gets 204. */
function setup({ storage = fakeStorage(), start, answers = [], beaconWorks = true } = {}) {
    const clock = { now: 1_800_000_000_000 };
    const posts = [];
    const beacons = [];
    const recorder = createRecorder({
        now: () => clock.now,
        storage: () => storage,
        start: { pathname: '/dashboard', search: '', host: 'edutube.example', referrer: '', ...start },
        device: 'phone',
        post: (body) => {
            posts.push(JSON.parse(body));
            const answer = answers.shift() ?? { status: 204 };
            return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
        },
        beacon: (body) => {
            if (beaconWorks) beacons.push(JSON.parse(body));
            return beaconWorks;
        },
    });
    return { clock, storage, posts, beacons, recorder };
}

const HOME = { route: '/dashboard' };
const fill = (recorder, count) => {
    for (let i = 0; i < count; i += 1) recorder.record('page_view', HOME);
};

// ---- Route templates

/** Every page under src/app, as Next routes it. */
function pagesOnDisk(dir = path.join(SRC, 'app'), route = '') {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        if (entry.isDirectory()) return pagesOnDisk(path.join(dir, entry.name), `${route}/${entry.name}`);
        return /^page\.jsx?$/.test(entry.name) ? [route || '/'] : [];
    });
}

test('the route list is exactly the pages of the app', () => {
    assert.deepEqual([...ROUTES].sort(), pagesOnDisk().sort());
});

test('a path becomes its route template; ids stay out of it', () => {
    assert.equal(routePlace('/').route, '/');
    assert.equal(routePlace('/dashboard').route, '/dashboard');
    assert.equal(routePlace('/dashboard/').route, '/dashboard');
    assert.equal(routePlace('/teacher/7').route, '/teacher/[id]');
    assert.equal(routePlace('/admin-dashboard/course-instances/12/lectures').route, '/admin-dashboard/course-instances/[id]/lectures');
    assert.equal(routePlace('/teacher-dashboard/course-requests/new').route, '/teacher-dashboard/course-requests/new', 'a fixed page wins over [id]');
    assert.equal(routePlace('/teacher-dashboard/course-requests/5').route, '/teacher-dashboard/course-requests/[id]');
});

test('the course pages say which course', () => {
    assert.deepEqual(routePlace('/course_page/12'), { route: '/course_page/[id]', course_instance_id: 12 });
    assert.deepEqual(routePlace('/course-overview/12'), { route: '/course-overview/[id]', course_instance_id: 12 });
    assert.deepEqual(routePlace('/course_page/abc'), { route: '/course_page/[id]' });
    assert.deepEqual(routePlace('/teacher/12'), { route: '/teacher/[id]' }, 'a teacher is not a course');
});

test('an address that is no page of ours is never sent', () => {
    for (const bad of ['/some.person@example.com', '/dashboard/secret-token', '/course_page/1/2', '', null, undefined]) {
        assert.deepEqual(routePlace(bad), { route: '/_not-found' });
    }
});

// ---- Entry and device

test('entry: a course or lecture page opened from outside is a shared link', () => {
    const at = (pathname, referrer = '', search = '') => entryKind({ pathname, search, referrer, host: 'edutube.example' });
    assert.equal(at('/course_page/12'), 'shared_link');
    assert.equal(at('/course-overview/12'), 'shared_link');
    assert.equal(at('/course_page/12', 'https://chat.example/'), 'shared_link');
    assert.equal(at('/dashboard'), 'direct');
    assert.equal(at('/', 'https://chat.example/'), 'direct');
    assert.equal(at('/teacher/12'), 'direct');
});

test('entry: coming from EduTube itself is internal; ?ref=share is always a shared link', () => {
    const at = (pathname, referrer = '', search = '') => entryKind({ pathname, search, referrer, host: 'edutube.example' });
    assert.equal(at('/course_page/12', 'https://edutube.example/dashboard'), 'internal');
    assert.equal(at('/dashboard', 'https://edutube.example/login'), 'internal');
    assert.equal(at('/course_page/12', 'https://edutube.example.evil.example/'), 'shared_link');
    assert.equal(at('/course_page/12', 'not a url'), 'shared_link');
    assert.equal(at('/dashboard', '', '?ref=share'), 'shared_link');
    assert.equal(at('/course_page/12', 'https://edutube.example/', '?chapter=1&ref=share'), 'shared_link');
    assert.equal(at('/dashboard', '', '?ref=other'), 'direct');
});

test('device: touch first and small is a phone, touch first and large a tablet, anything else a desktop', () => {
    assert.equal(deviceKind({ coarse: true, touchPoints: 5, width: 390, height: 844 }), 'phone');
    assert.equal(deviceKind({ coarse: true, touchPoints: 5, width: 844, height: 390 }), 'phone', 'on its side');
    assert.equal(deviceKind({ coarse: true, touchPoints: 5, width: 820, height: 1180 }), 'tablet');
    assert.equal(deviceKind({ coarse: false, touchPoints: 10, width: 1366, height: 768 }), 'desktop', 'a laptop with a touch screen');
    assert.equal(deviceKind({ coarse: false, touchPoints: 0, width: 390, height: 844 }), 'desktop', 'a narrow window');
});

// ---- Events

test('every event has the time, kind, route, device and entry, and no empty field', async () => {
    const { clock, posts, recorder } = setup({ start: { pathname: '/course_page/12' } });
    recorder.pageView('/course_page/12');
    recorder.record('lecture_play', routePlace('/course_page/12'), { lecture_id: 340, pos: 61.44, dur: 1830 });
    recorder.record('lecture_heartbeat', routePlace('/course_page/12'), { lecture_id: 340, pos: null, dur: 0 });
    recorder.flush();
    const common = { t: clock.now, route: '/course_page/[id]', course_instance_id: 12, device: 'phone', entry: 'shared_link' };
    assert.match(posts[0].session_id, UUID);
    assert.deepEqual(Object.keys(posts[0]), ['session_id', 'events']);
    assert.deepEqual(posts[0].events, [
        { ...common, kind: 'page_view' },
        { ...common, kind: 'lecture_play', lecture_id: 340, pos: 61.4, dur: 1830 },
        { ...common, kind: 'lecture_heartbeat', lecture_id: 340 },
    ]);
});

test('a value the contract refuses is left out, so it cannot spoil the batch', () => {
    const { posts, recorder } = setup();
    for (const bad of [-1, 86_401, NaN, Infinity, 'x', undefined]) {
        recorder.record('lecture_pause', HOME, { lecture_id: 3, pos: bad, dur: bad });
    }
    recorder.record('embed_error', HOME, { lecture_id: 3, pos: 5, dur: 9 });
    recorder.flush();
    assert.equal(posts[0].events.length, 7);
    for (const event of posts[0].events) {
        assert.equal('pos' in event || 'dur' in event, false, JSON.stringify(event));
    }
});

test('a lecture event without a usable lecture id is not recorded', () => {
    const { posts, recorder } = setup();
    for (const bad of [undefined, null, 0, -4, 1.5, 'abc', 2_147_483_648]) recorder.record('lecture_play', HOME, { lecture_id: bad });
    recorder.flush();
    assert.equal(posts.length, 0);
});

test('the same path twice in a row is one page view', () => {
    const { posts, recorder } = setup();
    recorder.pageView('/dashboard');
    recorder.pageView('/dashboard');
    recorder.pageView('/browse');
    recorder.pageView('/dashboard');
    recorder.flush();
    assert.deepEqual(posts[0].events.map((e) => e.route), ['/dashboard', '/browse', '/dashboard']);
});

// ---- The visit (session id and entry)

test('the visit id and entry survive a reload, whatever page is reloaded', () => {
    const first = setup({ start: { pathname: '/course_page/12' } });
    first.recorder.pageView('/course_page/12');
    first.recorder.flush();
    const second = setup({ storage: first.storage, start: { pathname: '/dashboard' } });
    second.recorder.pageView('/dashboard');
    second.recorder.flush();
    assert.equal(second.posts[0].session_id, first.posts[0].session_id);
    assert.equal(second.posts[0].events[0].entry, 'shared_link');
});

test('a damaged stored visit is replaced', () => {
    for (const stored of ['{', 'null', '{"id":"x","entry":"direct"}', '{"id":"3f0c1c1e-6f0a-4f53-9a55-0d6f5f0f7b1a","entry":"odd"}']) {
        const seed = setup();
        seed.recorder.pageView('/');
        const [key] = Object.keys(seed.storage.items);
        const { posts, recorder } = setup({ storage: fakeStorage({ [key]: stored }) });
        recorder.pageView('/');
        recorder.flush();
        assert.match(posts[0].session_id, UUID);
        assert.equal(posts[0].events[0].entry, 'direct');
    }
});

test('with storage blocked it still records, under one id for the page', () => {
    const { posts, recorder } = setup({ storage: null }); // null.getItem throws
    recorder.pageView('/');
    recorder.flush();
    recorder.pageView('/browse');
    return settled().then(() => {
        recorder.flush();
        assert.equal(posts.length, 2);
        assert.equal(posts[0].session_id, posts[1].session_id);
    });
});

test('logout: what happened before goes out under the old id, then a new visit starts', async () => {
    const { posts, recorder, storage } = setup({ start: { pathname: '/course_page/12' } });
    recorder.onLeave(() => recorder.record('lecture_pause', HOME, { lecture_id: 3 }));
    recorder.pageView('/course_page/12');
    recorder.endVisit();
    assert.deepEqual(posts[0].events.map((e) => e.kind), ['page_view', 'lecture_pause']);
    recorder.pageView('/login');
    await settled();
    recorder.flush();
    assert.notEqual(posts[1].session_id, posts[0].session_id);
    assert.equal(posts[1].events[0].entry, 'internal');
    assert.ok(Object.values(storage.items)[0].includes(posts[1].session_id));
});

test('logout: a batch that fails afterwards is not sent again as the next person', async () => {
    const { posts, recorder } = setup({ answers: [{ status: 500 }] });
    recorder.pageView('/');
    recorder.flush();
    recorder.endVisit();
    await settled();
    recorder.flush();
    assert.equal(posts.length, 1);
});

test('logout during a 429 wait drops the queue instead of sending it later as someone else', async () => {
    const { clock, posts, recorder } = setup({ answers: [{ status: 429, retryAfter: 60 }] });
    recorder.pageView('/');
    recorder.flush();
    await settled();
    recorder.pageView('/browse');
    recorder.endVisit();
    clock.now += BACKOFF_MS;
    recorder.flush();
    assert.equal(posts.length, 1);
});

// ---- The queue

test('nothing to say, nothing sent', () => {
    const { posts, recorder } = setup();
    recorder.flush();
    assert.equal(posts.length, 0);
});

test('50 events go at once, without waiting for the timer', async () => {
    const { posts, recorder } = setup();
    fill(recorder, MAX_EVENTS - 1);
    assert.equal(posts.length, 0);
    fill(recorder, 1);
    assert.equal(posts.length, 1);
    assert.equal(posts[0].events.length, MAX_EVENTS);
});

test('one batch at a time; what piles up meanwhile follows, 50 at most per batch', async () => {
    const { posts, recorder } = setup();
    fill(recorder, MAX_EVENTS * 2 + 10);
    assert.equal(posts.length, 1);
    await settled();
    assert.deepEqual(posts.map((p) => p.events.length), [MAX_EVENTS, MAX_EVENTS]);
    recorder.flush();
    assert.equal(posts.at(-1).events.length, 10);
});

test('a batch stays under the size limit, counted in bytes', async () => {
    const storage = fakeStorage();
    const sizes = [];
    const recorder = createRecorder({
        now: () => 1_800_000_000_000,
        storage: () => storage,
        start: { pathname: '/', search: '', host: 'edutube.example', referrer: '' },
        device: 'desktop',
        post: (body) => { sizes.push(Buffer.byteLength(body)); return Promise.resolve({ status: 204 }); },
        beacon: () => false,
    });
    for (let i = 0; i < MAX_EVENTS; i += 1) recorder.record('search', { route: '/browse' }, { term: 'ਗ'.repeat(300), results: 0 });
    for (let i = 0; i < 6; i += 1) { await settled(); recorder.flush(); }
    assert.ok(sizes.length > 1);
    assert.ok(Math.max(...sizes) <= MAX_BYTES, `${Math.max(...sizes)} bytes`);
});

test('the queue is bounded: the oldest events go first', async () => {
    const { clock, posts, recorder } = setup({ answers: [{ status: 429, retryAfter: 60 }] });
    recorder.pageView('/');
    recorder.flush();
    await settled();
    for (let i = 0; i < MAX_QUEUE + 20; i += 1) { clock.now += 1; recorder.record('page_view', HOME); }
    const last = clock.now;
    clock.now += BACKOFF_MS;
    const seen = [];
    for (let i = 0; i < 20; i += 1) { recorder.flush(); await settled(); }
    for (const post of posts.slice(2)) seen.push(...post.events);
    assert.equal(seen.length, MAX_QUEUE);
    assert.equal(seen.at(-1).t, last);
});

// ---- Answers

test('429: silent for as long as the server asks, then the same batch again', async () => {
    const { clock, posts, beacons, recorder } = setup({ answers: [{ status: 429, retryAfter: 60 }] });
    recorder.pageView('/');
    recorder.flush();
    await settled();
    fill(recorder, MAX_EVENTS); // a full queue does not break the silence
    clock.now += 60_000 - 1;
    recorder.flush();
    recorder.leave(); // nor does leaving the page
    assert.equal(posts.length, 1);
    assert.equal(beacons.length, 0);
    clock.now += 1;
    recorder.flush();
    assert.deepEqual(posts[1], posts[0]);
});

test('429 without Retry-After waits BACKOFF_MS', async () => {
    const { clock, posts, recorder } = setup({ answers: [{ status: 429 }] });
    recorder.pageView('/');
    recorder.flush();
    await settled();
    clock.now += BACKOFF_MS - 1;
    recorder.flush();
    assert.equal(posts.length, 1);
    clock.now += 1;
    recorder.flush();
    assert.equal(posts.length, 2);
});

test('a server error or no answer: once more on the next flush, then dropped', async () => {
    for (const failure of [{ status: 500 }, { status: 503, retryAfter: 2 }, new TypeError('Failed to fetch')]) {
        const { clock, posts, recorder } = setup({ answers: [failure, failure] });
        recorder.pageView('/');
        recorder.flush();
        await settled();
        clock.now += 1;
        fill(recorder, MAX_EVENTS + 1);
        assert.equal(posts.length, 1, 'not hammered again at once');
        clock.now += FLUSH_MS;
        recorder.flush();
        await settled();
        assert.deepEqual(posts[1], posts[0]);
        clock.now += FLUSH_MS;
        recorder.flush();
        await settled();
        assert.equal(posts.filter((p) => p.events[0].t === posts[0].events[0].t).length, 2, 'sent twice at most');
    }
});

test('204 and refusals (400, 401, 403, 404) are final: never sent again', async () => {
    for (const status of [204, 400, 401, 403, 404]) {
        const { clock, posts, recorder } = setup({ answers: [{ status }] });
        recorder.pageView('/');
        recorder.flush();
        await settled();
        clock.now += FLUSH_MS;
        recorder.flush();
        assert.equal(posts.length, 1, `after ${status}`);
    }
});

// ---- Leaving the page

test('leaving: the leave hooks run, then everything goes by beacon', () => {
    const { posts, beacons, recorder } = setup();
    recorder.pageView('/');
    const off = recorder.onLeave(() => recorder.record('lecture_pause', HOME, { lecture_id: 3 }));
    recorder.onLeave(() => { throw new Error('a broken hook'); });
    recorder.leave();
    assert.equal(posts.length, 0);
    assert.deepEqual(beacons[0].events.map((e) => e.kind), ['page_view', 'lecture_pause']);
    off();
    recorder.leave();
    assert.equal(beacons.length, 1, 'nothing left, nothing sent');
});

test('leaving: a batch waiting for its second try goes too; one still on its way does not', async () => {
    const failed = setup({ answers: [{ status: 500 }] });
    failed.recorder.pageView('/');
    failed.recorder.flush();
    await settled();
    failed.recorder.leave();
    assert.equal(failed.beacons.length, 1);

    const onItsWay = setup();
    onItsWay.recorder.pageView('/');
    onItsWay.recorder.flush();
    onItsWay.recorder.leave();
    assert.equal(onItsWay.beacons.length, 0, 'it would count twice');
});

test('leaving without a working beacon falls back to a normal request', () => {
    const { posts, recorder } = setup({ beaconWorks: false });
    recorder.pageView('/');
    recorder.leave();
    assert.equal(posts.length, 1);
});

test('nothing it is given or that breaks around it throws into the page', async () => {
    const recorder = createRecorder({
        now: () => Date.now(),
        storage: () => { throw new Error('SecurityError'); },
        start: {},
        device: undefined,
        post: () => { throw new Error('blocked'); },
        beacon: () => { throw new Error('blocked'); },
    });
    assert.doesNotThrow(() => {
        recorder.pageView();
        recorder.pageView('/');
        recorder.record('lecture_play');
        recorder.record('lecture_play', null, null);
        recorder.flush();
        recorder.leave();
        recorder.endVisit();
        recorder.pageView('/');
        recorder.flush();
    });
    await settled(); // an unhandled rejection would fail the run
});

// ---- The lecture player

function player() {
    const clock = { now: 1_000_000 };
    const events = [];
    const tracker = createLectureTracker({
        now: () => clock.now,
        record: (kind, place, fields) => events.push({ kind, route: place.route, ...fields }),
    });
    /** Plays for `seconds`, polled once a second like the page does. */
    const run = (from, seconds) => {
        for (let i = 1; i <= seconds; i += 1) {
            clock.now += 1000;
            tracker.tick(from + i, 600);
        }
    };
    return { clock, events, tracker, run, kinds: () => events.map((e) => e.kind) };
}

test('play, a heartbeat every 15 s while playing, pause: with the second and the length', () => {
    const { events, tracker, run, kinds } = player();
    tracker.open(7, '/course_page/12');
    tracker.play(100, 600);
    run(100, 40);
    tracker.pause(140, 600);
    run(140, 60);
    assert.equal(HEARTBEAT_MS, 15_000);
    assert.deepEqual(kinds(), ['lecture_play', 'lecture_heartbeat', 'lecture_heartbeat', 'lecture_pause']);
    assert.deepEqual(events[1], { kind: 'lecture_heartbeat', route: '/course_page/[id]', lecture_id: 7, pos: 115, dur: 600 });
    assert.equal(events[3].pos, 140);
});

test('no heartbeat before playing or while buffering; a short stall is the same play', () => {
    const { tracker, run, kinds } = player();
    tracker.open(7, '/course_page/12');
    run(0, 30);
    assert.deepEqual(kinds(), []);
    tracker.play(0, 600);
    run(0, 10);
    tracker.stall();
    run(10, 10);
    assert.deepEqual(kinds(), ['lecture_play'], 'not while buffering');
    tracker.play(10, 600);
    run(10, 1);
    assert.deepEqual(kinds(), ['lecture_play', 'lecture_heartbeat']);
});

test('a long stall is not counted as watching: playing starts afresh', () => {
    const { tracker, run, kinds } = player();
    tracker.open(7, '/course_page/12');
    tracker.play(0, 600);
    tracker.stall();
    run(0, 30);
    tracker.play(0, 600);
    assert.deepEqual(kinds(), ['lecture_play', 'lecture_play']);
});

test('end: lecture_end at the end of the video, and nothing after it until it plays again', () => {
    const { events, tracker, run, kinds } = player();
    tracker.open(7, '/course_page/12');
    tracker.play(595, 600);
    tracker.end(600);
    tracker.end(600); // YouTube can say it twice
    run(600, 30);
    tracker.leave();
    assert.deepEqual(kinds(), ['lecture_play', 'lecture_end']);
    assert.equal(events[1].pos, 600);
    tracker.play(0, 600);
    assert.equal(kinds().at(-1), 'lecture_play');
});

test('leaving while it plays is a pause at the last known second; leaving a paused one is nothing', () => {
    const { events, tracker, run, kinds } = player();
    tracker.open(7, '/course_page/12');
    tracker.play(100, 600);
    run(100, 5);
    tracker.leave();
    tracker.leave();
    assert.deepEqual(kinds(), ['lecture_play', 'lecture_pause']);
    assert.equal(events[1].pos, 105);
});

test('another lecture: the old one is left where it was, the new one starts unknown', () => {
    const { events, tracker, run } = player();
    tracker.open(7, '/course_page/12');
    tracker.play(100, 600);
    run(100, 5);
    tracker.open(8, '/course_page/12');
    tracker.play(null, null);
    assert.deepEqual(events.slice(1).map(({ kind, lecture_id, pos }) => [kind, lecture_id, pos]), [
        ['lecture_pause', 7, 105],
        ['lecture_play', 8, undefined],
    ]);
});

test('an embed error is recorded for its lecture, after the pause if it was playing', () => {
    const { events, tracker } = player();
    tracker.open(7, '/course_page/12');
    tracker.fail();
    tracker.play(3, 600);
    tracker.fail();
    assert.deepEqual(events.map((e) => [e.kind, e.lecture_id]), [
        ['embed_error', 7], ['lecture_play', 7], ['lecture_pause', 7], ['embed_error', 7],
    ]);
});

// ---- Logout

test('every place that logs out ends the visit first', () => {
    const files = readdirSync(SRC, { recursive: true })
        .filter((name) => /\.jsx?$/.test(name) && !name.startsWith(path.join('app', 'api')))
        .map((name) => [name, readFileSync(path.join(SRC, name), 'utf8')]);
    const calls = (text, pattern) => (text.match(pattern) || []).length;
    let found = 0;
    for (const [name, text] of files) {
        const logouts = calls(text, /(?:fetch|post)\('\/api\/logout'/g);
        found += logouts;
        assert.equal(calls(text, /\bendVisit\(\);\s*(?:await fetch|return this\.post)\('\/api\/logout'/g), logouts, name);
    }
    assert.ok(found >= 6);
});
