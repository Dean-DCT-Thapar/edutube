import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cssMs, sideShifts } from '../src/app/component/shell/sideMotion.js';

// Where something stands on screen: its resting place, plus the page's shift, plus its own.
const seen = (base, page, own) => base + page + own;

test('everything starts exactly where it was and ends exactly where it belongs', () => {
    const at = {
        main: { before: 240, after: 72 },
        search: { before: 264, after: 236 },
        logo: { before: 64, base: 96, after: 96 },
    };
    const s = sideShifts(at);
    for (const [name, base] of [['search', at.search.after], ['logo', at.logo.base]]) {
        assert.equal(seen(base, s.main[0], s[name][0]), at[name].before, `${name} start`);
        assert.equal(seen(base, s.main[1], s[name][1]), at[name].after, `${name} end`);
    }
    assert.equal(at.main.after + s.main[0], at.main.before);
    assert.equal(s.main[1], 0);
});

test('opening ends with the page logo on top of the sidebar logo it hands over to', () => {
    const s = sideShifts({
        main: { before: 72, after: 240 }, search: null, logo: { before: 96, base: 264, after: 64 },
    });
    assert.equal(seen(264, s.main[0], s.logo[0]), 96);
    assert.equal(seen(264, s.main[1], s.logo[1]), 64);
    assert.equal(s.search, null);
});

test('cssMs reads both units, as the build rewrites 240ms to .24s', () => {
    assert.equal(cssMs('240ms'), 240);
    assert.equal(cssMs(' .24s'), 240);
    assert.equal(cssMs(''), 0);
});
