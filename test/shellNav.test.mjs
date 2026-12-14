import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    ADMIN_NAV, COURSE_TINTS, TEACHER_NAV, activeCourseId, activeNavId, courseMonogram, courseTint, pathMatches, roleLabel,
    searchHref, sidebarCourses, staffNav,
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

test('teacher pages light up the teacher nav entry they belong to', () => {
    const items = TEACHER_NAV.groups.flat();
    assert.equal(activeNavId('/teacher-dashboard', items), 'overview');
    assert.equal(activeNavId('/teacher-dashboard/', items), 'overview');
    assert.equal(activeNavId('/teacher-dashboard/instances', items), 'courses');
    assert.equal(activeNavId('/teacher-dashboard/instances/12', items), 'courses');
    assert.equal(activeNavId('/teacher-dashboard/course-requests/new', items), 'requests');
    assert.equal(activeNavId('/teacher-dashboard/course-requests/5', items), 'requests');
    assert.equal(activeNavId('/teacher-dashboard/settings', items), 'settings');
    assert.equal(activeNavId('/dashboard', items), null);
});

test('admin pages light up the admin nav entry they belong to', () => {
    const items = ADMIN_NAV.groups.flat();
    assert.equal(activeNavId('/admin-dashboard', items), 'overview');
    assert.equal(activeNavId('/admin-dashboard/analytics', items), 'analytics');
    assert.equal(activeNavId('/admin-dashboard/course-templates', items), 'courses');
    assert.equal(activeNavId('/admin-dashboard/course-instances/3/lectures', items), 'courses');
    assert.equal(activeNavId('/admin-dashboard/teachers', items), 'teachers');
    assert.equal(activeNavId('/admin-dashboard/users', items), 'users');
    assert.equal(activeNavId('/admin-dashboard/course-requests/9', items), 'requests');
    assert.equal(activeNavId('/admin-dashboard/settings', items), 'settings');
    assert.equal(activeNavId('/admin-dashboard/cli-keys', items), 'cli-keys');
    assert.equal(activeNavId('/admin-dashboard/monitoring', items), 'monitoring');
    // An overview lights up on its own page only, not on the pages below it.
    assert.equal(activeNavId('/admin-dashboard/profile', items), null);
});

test('every staff nav entry opens a page under its own role', () => {
    for (const [nav, base] of [[TEACHER_NAV, '/teacher-dashboard'], [ADMIN_NAV, '/admin-dashboard']]) {
        assert.equal(nav.home, base);
        const items = nav.groups.flat();
        assert.equal(new Set(items.map((i) => i.id)).size, items.length);
        for (const item of items) {
            assert.ok(pathMatches(item.href, base), item.href);
            assert.equal(activeNavId(item.href, items), item.id, item.href);
        }
    }
});

test('the nav and label for each role', () => {
    assert.equal(staffNav('teacher'), TEACHER_NAV);
    assert.equal(staffNav('admin'), ADMIN_NAV);
    assert.equal(staffNav('student'), null);
    assert.equal(staffNav(undefined), null);
    assert.equal(roleLabel('admin'), 'Administrator');
    assert.equal(roleLabel('teacher'), 'Teacher');
    assert.equal(roleLabel('other'), '');
});
