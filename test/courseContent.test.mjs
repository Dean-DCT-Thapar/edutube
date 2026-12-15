// F2: an empty course must not crash, a missing course is "not found", and Start goes to a
// lecture that exists.
import './helpers/register.mjs';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startFakeBackend } from './helpers/fakeBackend.mjs';
import { firstLecture, firstLectureHref, courseLoadFailure } from '../src/utils/courseContent.js';

const lecture = (n) => ({ lecture_number: n, lecture_title: `L${n}` });

test('firstLecture: null for an empty course or one whose chapters have no lectures', () => {
    assert.equal(firstLecture([]), null);
    assert.equal(firstLecture(undefined), null);
    assert.equal(firstLecture([{ chapter_number: 1, lectures: [] }, { chapter_number: 2 }]), null);
    assert.equal(firstLectureHref(7, []), null);
});

test('firstLecture: the lowest-numbered lecture of the first chapter that has any', () => {
    const chapters = [
        { chapter_number: 3, lectures: [lecture(1)] },
        { chapter_number: 1, lectures: [] },
        { chapter_number: 2, lectures: [lecture(4), lecture(2)] },
    ];
    assert.deepEqual(firstLecture(chapters), { chapter: 2, lecture: 2 });
    assert.equal(firstLectureHref(7, chapters), '/course_page/7?chapter=2&lecture=2');
});

test('courseLoadFailure: 404 and 400 mean missing, anything else failed', () => {
    assert.equal(courseLoadFailure({ status: 404 }), 'missing');
    assert.equal(courseLoadFailure({ status: 400 }), 'missing');
    assert.equal(courseLoadFailure({ response: { status: 404 } }), 'missing');
    assert.equal(courseLoadFailure({ status: 500 }), 'failed');
    assert.equal(courseLoadFailure(new Error('network down')), 'failed');
    assert.equal(courseLoadFailure(undefined), 'failed');
});

// The /api/courses/:id proxy, against a fake backend.
let backend;
let GET;
let NextRequest;

before(async () => {
    backend = await startFakeBackend({
        extra(req) {
            const m = /^\/api\/courses\/([^/?]+)$/.exec(req.url);
            if (req.method !== 'GET' || !m) return undefined;
            if (m[1] === '1') return [200, [{ chapter_number: 1, lectures: [lecture(1)] }]];
            if (m[1] === '3') return [200, []];
            if (m[1] === 'abc') return [400, { message: 'Invalid course instance ID' }];
            if (m[1] === '500') return [500, { message: 'boom' }];
            return [404, { message: 'Course instance not found' }];
        },
    });
    process.env.BACKEND_URL = backend.url;
    ({ NextRequest } = await import('next/server'));
    ({ GET } = await import('../src/app/api/courses/[id]/route.js'));
});
after(() => backend.close());

const load = (id) => GET(new NextRequest(`http://localhost:4000/api/courses/${id}`), {
    params: Promise.resolve({ id }),
});

test('course proxy: passes a course and an empty course through', async () => {
    const full = await load('1');
    assert.equal(full.status, 200);
    assert.equal((await full.json()).length, 1);
    const empty = await load('3');
    assert.equal(empty.status, 200);
    assert.deepEqual(await empty.json(), []);
});

test('course proxy: a missing course is 404 and a bad id 400, not 500', async () => {
    assert.equal((await load('999999')).status, 404);
    assert.equal((await load('abc')).status, 400);
});

test('course proxy: other backend failures are 500 without the backend error text', async () => {
    const res = await load('500');
    assert.equal(res.status, 500);
    assert.doesNotMatch(JSON.stringify(await res.json()), /boom/);
});
