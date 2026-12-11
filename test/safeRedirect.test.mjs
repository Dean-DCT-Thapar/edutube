import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeInternalPath } from '../src/utils/safeRedirect.js';

test('keeps same-origin relative paths', () => {
    assert.equal(safeInternalPath('/admin-dashboard'), '/admin-dashboard');
    assert.equal(
        safeInternalPath('/admin-dashboard/course-instances/1/lectures?chapterId=2'),
        '/admin-dashboard/course-instances/1/lectures?chapterId=2'
    );
    assert.equal(safeInternalPath('/course_page/1?chapter=1&lecture=2#top'), '/course_page/1?chapter=1&lecture=2#top');
});

test('rejects anything that can leave the site', () => {
    for (const value of [
        '//evil.example',
        '//evil.example/path',
        '/\\evil.example',
        '/\\/evil.example',
        '/\t/evil.example',
        '/\n/evil.example',
        'https://evil.example',
        'javascript:alert(1)',
        'evil.example',
        '',
        null,
        undefined,
        ['/ok']
    ]) {
        assert.equal(safeInternalPath(value), null, JSON.stringify(value));
    }
});
