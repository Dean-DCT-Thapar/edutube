import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    BOOT_SCRIPT, COURSES_KEY, SIDE_KEY, THEME_KEY,
    effectiveTheme, layoutFor, nextTheme, readCachedCourses, readSide, readTheme, saveSide, saveTheme, writeCachedCourses,
} from '../src/app/component/shell/state.js';

function memoryStorage(initial = {}) {
    const data = new Map(Object.entries(initial));
    return {
        getItem: (k) => (data.has(k) ? data.get(k) : null),
        setItem: (k, v) => { data.set(k, String(v)); },
        removeItem: (k) => { data.delete(k); },
        data,
    };
}

const broken = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
};

test('the theme follows the system until one is chosen', () => {
    assert.equal(readTheme(memoryStorage()), null);
    assert.equal(effectiveTheme(null, true), 'dark');
    assert.equal(effectiveTheme(null, false), 'light');
    assert.equal(effectiveTheme('light', true), 'light');
    assert.equal(effectiveTheme('dark', false), 'dark');
});

test('a chosen theme is kept, and only light or dark is accepted', () => {
    const s = memoryStorage();
    assert.equal(saveTheme(s, 'dark'), true);
    assert.equal(s.data.get(THEME_KEY), 'dark');
    assert.equal(readTheme(s), 'dark');
    assert.equal(saveTheme(s, 'sepia'), false);
    assert.equal(readTheme(s), 'dark');
    assert.equal(readTheme(memoryStorage({ [THEME_KEY]: 'neon' })), null);
});

test('the toggle flips the theme on screen', () => {
    assert.equal(nextTheme('dark'), 'light');
    assert.equal(nextTheme('light'), 'dark');
});

test('the sidebar is full unless the rail was chosen', () => {
    assert.equal(readSide(memoryStorage()), 'full');
    assert.equal(readSide(memoryStorage({ [SIDE_KEY]: 'rail' })), 'rail');
    assert.equal(readSide(memoryStorage({ [SIDE_KEY]: 'weird' })), 'full');
    const s = memoryStorage();
    assert.equal(saveSide(s, 'rail'), true);
    assert.equal(s.data.get(SIDE_KEY), 'rail');
    assert.equal(saveSide(s, 'half'), false);
});

test('blocked storage falls back quietly', () => {
    assert.equal(readTheme(broken), null);
    assert.equal(readSide(broken), 'full');
    assert.equal(saveTheme(broken, 'dark'), false);
    assert.equal(saveSide(broken, 'rail'), false);
    assert.equal(readTheme(undefined), null);
});

test('layout by width: phone drawer, tablet rail, wide sidebar', () => {
    assert.equal(layoutFor(390), 'phone');
    assert.equal(layoutFor(767), 'phone');
    assert.equal(layoutFor(768), 'tablet');
    assert.equal(layoutFor(1099), 'tablet');
    assert.equal(layoutFor(1100), 'wide');
    assert.equal(layoutFor(1366), 'wide');
});

function runBoot(storage) {
    const attrs = {};
    const documentElement = { setAttribute: (k, v) => { attrs[k] = v; } };
    new Function('document', 'window', BOOT_SCRIPT)({ documentElement }, { localStorage: storage });
    return attrs;
}

test('the boot script applies the stored state before paint', () => {
    assert.deepEqual(runBoot(memoryStorage()), { 'data-side': 'full' });
    assert.deepEqual(
        runBoot(memoryStorage({ [THEME_KEY]: 'dark', [SIDE_KEY]: 'rail' })),
        { 'data-theme': 'dark', 'data-side': 'rail' },
    );
    assert.deepEqual(runBoot(memoryStorage({ [THEME_KEY]: '<x>' })), { 'data-side': 'full' });
    // Storage that throws must not break the page.
    assert.deepEqual(runBoot(broken), {});
});

test('the sidebar courses are remembered only for the same person', () => {
    const s = memoryStorage();
    const list = [{ id: 3, name: 'Data Structures' }];
    assert.equal(readCachedCourses(s, 7), null);
    assert.ok(writeCachedCourses(s, 7, list));
    assert.deepEqual(readCachedCourses(s, 7), list);
    assert.deepEqual(readCachedCourses(s, '7'), list);
    assert.equal(readCachedCourses(s, 8), null, 'another account sees nothing');
    assert.equal(readCachedCourses(s, null), null);
    writeCachedCourses(s, null);
    assert.equal(s.data.has(COURSES_KEY), false, 'signing out forgets it');
    s.setItem(COURSES_KEY, '{not json');
    assert.equal(readCachedCourses(s, 7), null);
    assert.equal(readCachedCourses(broken, 7), null);
    assert.equal(writeCachedCourses(broken, 7, list), false);
});
