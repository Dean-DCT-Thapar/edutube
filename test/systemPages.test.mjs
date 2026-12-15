// The 404, error and loading screens pick the shell (and the way out) from the address.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shellRoleFor, systemPageHome } from '../src/app/component/shell/systemPages.js';

test('admin and teacher areas keep their own shell; everything else is the student shell', () => {
    assert.equal(shellRoleFor('/admin-dashboard'), 'admin');
    assert.equal(shellRoleFor('/admin-dashboard/no-such-page'), 'admin');
    assert.equal(shellRoleFor('/teacher-dashboard/instances/9/x'), 'teacher');
    assert.equal(shellRoleFor('/no-such-page'), 'student');
    assert.equal(shellRoleFor('/course_page/999999'), 'student');
    assert.equal(shellRoleFor('/admin-dashboardx'), 'student');
    assert.equal(shellRoleFor('/teacher/4'), 'student');
    assert.equal(shellRoleFor(null), 'student');
});

test('the way out goes to that area\'s home', () => {
    assert.deepEqual(systemPageHome('student'), { href: '/browse', label: 'Browse courses' });
    assert.equal(systemPageHome('teacher').href, '/teacher-dashboard');
    assert.equal(systemPageHome('admin').href, '/admin-dashboard');
});
