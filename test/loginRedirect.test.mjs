import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterLoginPath, loginHref, redirectToLogin, roleHome, safeNext } from '../src/utils/loginRedirect.js';

const LECTURE = '/course_page/3?chapter=2&lecture=1';

test('loginHref carries the page to come back to', () => {
    assert.equal(loginHref(LECTURE), '/login?next=%2Fcourse_page%2F3%3Fchapter%3D2%26lecture%3D1');
    assert.equal(loginHref('/profile'), '/login?next=%2Fprofile');
    assert.equal(loginHref('/course-overview/1#about'), '/login?next=%2Fcourse-overview%2F1%23about');
});

test('loginHref drops targets that are off-site, missing or /login itself', () => {
    for (const value of [
        '//evil.example', 'https://evil.example', '/\\evil.example', '/\t/evil.example', 'javascript:alert(1)',
        '', null, undefined, '/login', '/login/', '/login?next=%2Fprofile', '/login#x'
    ]) {
        assert.equal(loginHref(value), '/login', JSON.stringify(value));
    }
    // Only the /login page itself is dropped, not paths that merely start with it.
    assert.equal(loginHref('/loginhelp'), '/login?next=%2Floginhelp');
});

test('afterLoginPath round-trips what loginHref built', () => {
    for (const path of [LECTURE, '/profile', '/teacher-dashboard/instances/4', '/course-overview/1#about']) {
        const search = new URL(loginHref(path), 'http://x.invalid').search;
        assert.equal(afterLoginPath(search, 'student'), path);
    }
});

test('afterLoginPath falls back to the role landing page', () => {
    assert.equal(afterLoginPath('', 'student'), '/dashboard');
    assert.equal(afterLoginPath('?next=', 'teacher'), '/teacher-dashboard');
    assert.equal(afterLoginPath('?next=%2F%2Fevil.example', 'admin'), '/admin-dashboard');
    assert.equal(afterLoginPath('?next=https%3A%2F%2Fevil.example', 'student'), '/dashboard');
    assert.equal(afterLoginPath('?next=%2Flogin', 'student'), '/dashboard');
    assert.equal(afterLoginPath(null, 'nobody'), null);
});

test('roleHome knows the three roles and nothing else', () => {
    assert.equal(roleHome('student'), '/dashboard');
    assert.equal(roleHome('teacher'), '/teacher-dashboard');
    assert.equal(roleHome('admin'), '/admin-dashboard');
    assert.equal(roleHome('toString'), null);
    assert.equal(roleHome(undefined), null);
});

test('safeNext keeps query and hash', () => {
    assert.equal(safeNext(LECTURE + '#t'), LECTURE + '#t');
});

test('redirectToLogin pushes the sign-in URL for the given page', () => {
    const pushed = [];
    redirectToLogin({ push: (url) => pushed.push(url) }, LECTURE);
    redirectToLogin({ push: (url) => pushed.push(url) }, '//evil.example');
    assert.deepEqual(pushed, ['/login?next=%2Fcourse_page%2F3%3Fchapter%3D2%26lecture%3D1', '/login']);
});
