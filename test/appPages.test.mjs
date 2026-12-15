// Every page file under src/app must export something: an empty page.jsx builds, but opening
// its address crashes the app ("Application error") instead of showing a page or a 404.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('../src/app/', import.meta.url));
const PAGE_FILE = /^(page|layout|loading|error|not-found|template|default)\.(js|jsx|ts|tsx)$/;

function pageFiles(dir) {
    return readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) return pageFiles(full);
        return PAGE_FILE.test(name) ? [full] : [];
    });
}

test('no page file under src/app is empty or exports nothing', () => {
    const files = pageFiles(APP);
    assert.ok(files.length > 20, 'found the page files');
    const broken = files.filter((file) => !/\bexport\b/.test(readFileSync(file, 'utf8')));
    assert.deepEqual(broken.map((f) => path.relative(APP, f)), []);
});
