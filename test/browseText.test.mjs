import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    appendNew, countText, lectureResultMeta, sortCourses, suggestionMeta, teacherMeta,
    teachesSomething, withLatestLecture,
} from '../src/app/component/browse/browseText.js';

const COURSES = [
    { id: 1, course_code: 'UCS405', course_name: 'Discrete Maths', latest_lecture_at: '2026-12-01T10:00:00.000Z' },
    { id: 2, course_code: 'UCS1001', course_name: 'algorithms', latest_lecture_at: null },
    { id: 3, course_code: 'UCS303', course_name: 'Operating Systems', latest_lecture_at: '2026-12-20T10:00:00.000Z' },
    { id: 4, course_code: 'UCS303', course_name: 'Networks' },
];
const ids = (list) => list.map((row) => row.id);

test('courses sort by newest lecture, code and name', () => {
    // No lectures: after the dated ones, by name.
    assert.deepEqual(ids(sortCourses(COURSES, 'updated')), [3, 1, 2, 4]);
    // Numbers in codes count as numbers; the same code goes by name.
    assert.deepEqual(ids(sortCourses(COURSES, 'code')), [4, 3, 1, 2]);
    assert.deepEqual(ids(sortCourses(COURSES, 'name')), [2, 1, 4, 3]);
});

test('best match keeps the order the search gave, and sorting never changes the list it was given', () => {
    assert.deepEqual(ids(sortCourses(COURSES, 'match')), [1, 2, 3, 4]);
    sortCourses(COURSES, 'name');
    assert.deepEqual(ids(COURSES), [1, 2, 3, 4]);
    assert.deepEqual(ids(sortCourses(COURSES, 'constructor')), [1, 2, 3, 4]);
});

test('search results take their newest lecture from the full course list', () => {
    const found = [{ id: 3, course_name: 'Operating Systems' }, { id: 9, course_name: 'New' }];
    assert.deepEqual(withLatestLecture(found, COURSES), [
        { id: 3, course_name: 'Operating Systems', latest_lecture_at: '2026-12-20T10:00:00.000Z' },
        { id: 9, course_name: 'New', latest_lecture_at: null },
    ]);
});

test('teachers without an active course are left out', () => {
    assert.equal(teachesSomething({ course_count: 2 }), true);
    assert.equal(teachesSomething({ course_count: 0 }), false);
    assert.equal(teachesSomething({}), false);
});

test('a second page never repeats a row', () => {
    assert.deepEqual(ids(appendNew([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 3 }])), [1, 2, 3]);
});

test('counts name only what was found', () => {
    assert.equal(countText({ courses: 3, lectures: 14, teachers: 1 }), '3 courses · 14 lectures · 1 teacher');
    assert.equal(countText({ courses: 1 }), '1 course');
    assert.equal(countText({ lectures: 2, courses: 0 }), '2 lectures');
    assert.equal(countText({}), '');
});

test('the line under a result leaves out what is missing', () => {
    assert.equal(
        lectureResultMeta({ course_code: 'UCS405', course_name: 'Discrete Maths', teacher_name: 'A. Rao' }),
        'UCS405 · Discrete Maths · A. Rao',
    );
    assert.equal(lectureResultMeta({ course_code: 'UCS405' }), 'UCS405');
    assert.equal(teacherMeta({ course_count: 1 }), '1 course');
});

test("a teacher suggestion doesn't show their email", () => {
    assert.equal(suggestionMeta({ type: 'teacher', subtitle: 'someone@example.com' }), 'Teacher');
    assert.equal(suggestionMeta({ type: 'course', subtitle: 'UCS405' }), 'UCS405');
});
