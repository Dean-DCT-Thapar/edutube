import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    COURSE_TINTS, activeCourseId, activeNavId, courseMonogram, courseTint, pathMatches, searchHref, sidebarCourses,
} from '../src/app/component/shell/nav.js';

test('each student page lights up its own nav entry', () => {
    assert.equal(activeNavId('/dashboard'), 'home');
    assert.equal(activeNavId('/browse'), 'browse');
    assert.equal(activeNavId('/browse/'), 'browse');
    assert.equal(activeNavId('/teachers'), 'teachers');
    assert.equal(activeNavId('/teacher/12'), 'teachers');
    assert.equal(activeNavId('/watchHistory'), 'history');
    assert.equal(activeNavId('/profile'), 'profile');
    assert.equal(activeNavId('/confirmPassword'), 'profile');
});

test('course pages and unknown pages light up no main entry', () => {
    assert.equal(activeNavId('/course-overview/3'), null);
    assert.equal(activeNavId('/course_page/3'), null);
    assert.equal(activeNavId('/'), null);
    assert.equal(activeNavId(''), null);
    assert.equal(activeNavId(undefined), null);
    // A prefix must end at a path segment.
    assert.equal(activeNavId('/dashboardx'), null);
    assert.equal(activeNavId('/teacher-dashboard'), null);
});

test('pathMatches stops at segment boundaries', () => {
    assert.equal(pathMatches('/teacher/4', '/teacher'), true);
    assert.equal(pathMatches('/teachers', '/teacher'), false);
    assert.equal(pathMatches('/browse?q=os', '/browse'), true);
});

test('the course a course page shows', () => {
    assert.equal(activeCourseId('/course-overview/7'), '7');
    assert.equal(activeCourseId('/course_page/7'), '7');
    assert.equal(activeCourseId('/course_page/7/'), '7');
    assert.equal(activeCourseId('/course-overview'), null);
    assert.equal(activeCourseId('/dashboard'), null);
    assert.equal(activeCourseId(null), null);
});

test('course monograms skip small words and fall back to the code', () => {
    assert.equal(courseMonogram('Data Structures'), 'DS');
    assert.equal(courseMonogram('Introduction to Algorithms'), 'IA');
    assert.equal(courseMonogram('Operating Systems Lab'), 'OS');
    assert.equal(courseMonogram('calculus'), 'C');
    assert.equal(courseMonogram('', 'UCS-303'), 'UC');
    assert.equal(courseMonogram('', ''), '?');
});

test('a course keeps its tile colour by id', () => {
    assert.equal(courseTint(1), courseTint('1'));
    assert.ok(COURSE_TINTS.includes(courseTint(5)));
    assert.ok(COURSE_TINTS.includes(courseTint('x')));
});

test('sidebar courses come from enrolled_courses and skip broken rows', () => {
    const list = sidebarCourses([
        { course_instance_id: 3, course_name: 'Data Structures', course_code: 'UCS301', teacher_name: 'T' },
        { course_instance_id: null, course_name: 'No id' },
        { course_instance_id: 4 },
        null,
    ]);
    assert.equal(list.length, 1);
    assert.deepEqual(list[0], {
        id: '3', name: 'Data Structures', code: 'UCS301', href: '/course-overview/3', monogram: 'DS', tint: courseTint(3),
    });
    assert.deepEqual(sidebarCourses(undefined), []);
    assert.deepEqual(sidebarCourses({}), []);
});

test('the top bar search goes to Browse', () => {
    assert.equal(searchHref('data structures'), '/browse?q=data%20structures');
    assert.equal(searchHref('  C++ & you '), '/browse?q=C%2B%2B%20%26%20you');
    assert.equal(searchHref('   '), '/browse');
    assert.equal(searchHref(undefined), '/browse');
});
