// Old or unfinished addresses go somewhere useful instead of a 404 or a dead page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import nextConfig from '../next.config.mjs';

const redirects = await nextConfig.redirects();
const target = (path) => redirects.find((r) => r.source === path);

test('/search opens Browse (the query string is kept by Next)', () => {
    assert.deepEqual(target('/search'), { source: '/search', destination: '/browse', permanent: false });
});

test('the placeholder admin Profile page opens admin Settings', () => {
    assert.equal(target('/admin-dashboard/profile')?.destination, '/admin-dashboard/settings');
});

test('redirects are temporary and stay on the site', () => {
    for (const r of redirects) {
        assert.equal(r.permanent, false, r.source);
        assert.match(r.destination, /^\/[^/\\]/, r.source);
    }
});
