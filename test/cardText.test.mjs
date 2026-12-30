import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    barPercent, clock, continueStatus, courseMeta, coursePercent, lectureHref, newLectureMeta, whenAdded,
} from '../src/app/component/cards/cardText.js';
import { courseThumbSources, isMissingFrame, youtubeFrame } from '../src/app/component/cards/thumbSources.js';

test('clock: m:ss, h:mm:ss, and nothing for an unknown length', () => {
    assert.equal(clock(592), '9:52');
    assert.equal(clock(5), '0:05');
    assert.equal(clock(3725), '1:02:05');
    for (const unknown of [0, null, undefined, -3, 'x']) assert.equal(clock(unknown), null);
});

test('barPercent: stays within 0-100 and shows anything started', () => {
    assert.deepEqual([0, 0.2, 48.4, 100, 130, null, 'x'].map(barPercent), [0, 1, 48, 100, 100, 0, 0]);
});

test('a course with 2 of 5 lectures watched has a 40% bar and says so', () => {
    const course = { course_code: 'UMA003', teacher_name: 'Dr. A', lecture_count: 5, watched_count: 2 };
    assert.equal(coursePercent(course), 40);
    assert.equal(courseMeta(course), 'UMA003 · Dr. A · 2\u00a0of\u00a05\u00a0watched');
});

test('no bar before the first watched lecture, or without lectures', () => {
    const course = { course_code: 'UTA018', teacher_name: 'Dr. A', lecture_count: 1, watched_count: 0 };
    assert.equal(coursePercent(course), 0);
    assert.equal(courseMeta(course), 'UTA018 · Dr. A · 1\u00a0lecture');
    const empty = { course_code: 'UCS310', teacher_name: null, lecture_count: 0, watched_count: 0 };
    assert.equal(coursePercent(empty), 0);
    assert.equal(courseMeta(empty), 'UCS310 · No\u00a0lectures\u00a0yet');
});

test('continueStatus: minutes left, percent when the length is unknown, "Up next"', () => {
    const lecture = { duration: 592, current_time: 284, progress: 48 };
    assert.equal(continueStatus({ state: 'resume', lecture }), '5 min left');
    assert.equal(continueStatus({ state: 'resume', lecture: { ...lecture, current_time: 585 } }), '1 min left');
    assert.equal(continueStatus({ state: 'resume', lecture: { duration: null, current_time: 240, progress: 62 } }), '62% watched');
    assert.equal(continueStatus({ state: 'next', lecture }), 'Up next');
});

test('lectureHref opens the lecture without a timestamp', () => {
    assert.equal(
        lectureHref('abc', { chapter_number: 2, lecture_number: 1, current_time: 284 }),
        '/course_page/abc?chapter=2&lecture=1',
    );
});

test('whenAdded counts calendar days, not 24-hour spans', () => {
    const now = new Date(2026, 11, 30, 0, 30);
    const at = (day, hour = 23) => new Date(2026, 11, day, hour).toISOString();
    assert.equal(whenAdded(new Date(2026, 11, 30, 0, 5).toISOString(), now), 'Today');
    assert.equal(whenAdded(at(29), now), 'Yesterday');
    assert.equal(whenAdded(at(28), now), '2 days ago');
    assert.equal(whenAdded(at(23), now), 'Last week');
    assert.equal(whenAdded(at(10), now), '2 weeks ago');
    assert.equal(whenAdded(null, now), null);
    assert.equal(newLectureMeta({ course_code: 'C1', teacher_name: '', created_at: at(29) }, now), 'C1 · Yesterday');
});

test('course thumbnails fall back from the upload to the first video to the code tile', () => {
    const all = { courseTemplateId: 't1', thumbnailVersion: 3, firstVideoId: 'dQw4w9WgXcQ' };
    const frame = 'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg';
    assert.deepEqual(courseThumbSources(all), ['/api/course-thumbnails/t1?v=3', frame]);
    assert.deepEqual(courseThumbSources({ ...all, thumbnailVersion: 0 }), [frame]);
    assert.deepEqual(courseThumbSources({ courseCode: 'C1' }), []);
    assert.equal(youtubeFrame(null), null);
});

test("YouTube's grey stand-in for a missing video counts as missing", () => {
    assert.equal(isMissingFrame(youtubeFrame('dQw4w9WgXcQ'), 120), true);
    assert.equal(isMissingFrame(youtubeFrame('dQw4w9WgXcQ'), 320), false);
    assert.equal(isMissingFrame('/api/course-thumbnails/t1?v=3', 100), false);
});
