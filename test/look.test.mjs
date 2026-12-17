// EDUTUBE_REDESIGN picks the look; only "on" turns the redesign on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveLook } from '../src/utils/look.js';

test('"on" in any case, with spaces around it, is the redesign', () => {
    assert.equal(resolveLook({ EDUTUBE_REDESIGN: 'on' }), 'new');
    assert.equal(resolveLook({ EDUTUBE_REDESIGN: 'ON' }), 'new');
    assert.equal(resolveLook({ EDUTUBE_REDESIGN: ' On \n' }), 'new');
});

test('off, unset, empty or anything else is the old look', () => {
    assert.equal(resolveLook({ EDUTUBE_REDESIGN: 'off' }), 'old');
    assert.equal(resolveLook({}), 'old');
    assert.equal(resolveLook(undefined), 'old');
    assert.equal(resolveLook({ EDUTUBE_REDESIGN: '' }), 'old');
    for (const value of ['true', '1', 'yes', 'onn', 'o n', 'enabled']) {
        assert.equal(resolveLook({ EDUTUBE_REDESIGN: value }), 'old', value);
    }
});
