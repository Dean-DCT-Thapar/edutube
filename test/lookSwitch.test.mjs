// The look switch (src/utils/look.js) must reach every page: each page's frame goes through a
// component that asks useLook(), so with EDUTUBE_REDESIGN off no page shows the redesign's shell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const read = (rel) => readFileSync(path.join(SRC, rel), 'utf8');

function files(dir, pattern) {
    return readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        if (statSync(full).isDirectory()) return files(full, pattern);
        return pattern.test(name) ? [full] : [];
    });
}
const rel = (full) => path.relative(SRC, full);
const importsOf = (source) => [...source.matchAll(/^\s*import\s[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);

const STUDENT_PAGES = [
    'app/dashboard/page.js',
    'app/browse/page.jsx',
    'app/course-overview/[id]/page.jsx',
    'app/course_page/[id]/page.js',
    'app/profile/page.jsx',
    'app/teacher/[id]/page.js',
    'app/teachers/page.js',
    'app/watchHistory/page.jsx',
    'app/confirmPassword/page.jsx',
];

// The redesign's frames, which only the switches may render.
const SHELL_FRAME = /component\/shell\/(AppShell|StaffFrame|SystemFrame)$|\/shell\/(AppShell|StaffFrame|SystemFrame)$/;
const SWITCHES = [
    'app/component/StudentFrame.jsx',
    'app/component/AdminLayout.jsx',
    'app/component/TeacherLayout.jsx',
    'app/not-found.js',
    'app/error.js',
    'app/loading.js',
];

test('every student page frames itself with StudentFrame', () => {
    for (const page of STUDENT_PAGES) {
        const imports = importsOf(read(page));
        assert.ok(imports.some((i) => /component\/StudentFrame$/.test(i)), `${page} does not use StudentFrame`);
    }
});

test('only the look switches import the redesign shell frames', () => {
    const offenders = files(path.join(SRC, 'app'), /\.(js|jsx)$/)
        .filter((full) => !rel(full).startsWith(`app${path.sep}component${path.sep}shell${path.sep}`))
        .filter((full) => importsOf(readFileSync(full, 'utf8')).some((i) => SHELL_FRAME.test(i)))
        .map(rel)
        .filter((file) => !SWITCHES.includes(file));
    assert.deepEqual(offenders, []);
});

test('each switch asks for the look', () => {
    for (const file of SWITCHES) {
        assert.match(read(file), /useLook\(\)|resolveLook\(process\.env\)/, `${file} does not switch on the look`);
    }
});

test('every admin and teacher page uses the switching layouts', () => {
    const pages = [
        ...files(path.join(SRC, 'app/admin-dashboard'), /^page\.(js|jsx)$/),
        ...files(path.join(SRC, 'app/teacher-dashboard'), /^page\.(js|jsx)$/),
    ];
    assert.ok(pages.length > 10, 'found the staff pages');
    const viaLayout = /component\/(AdminLayout|TeacherLayout|CourseInstancesPage|CourseTemplatesPage)$/;
    const missing = pages
        .filter((full) => {
            const source = readFileSync(full, 'utf8');
            const imports = importsOf(source);
            if (imports.some((i) => viaLayout.test(i))) return false;
            // A page that only redirects or 404s has no frame.
            return !/\b(redirect|notFound)\(/.test(source);
        })
        .map(rel);
    assert.deepEqual(missing, []);
    for (const page of ['app/component/CourseInstancesPage.jsx', 'app/component/CourseTemplatesPage.jsx']) {
        assert.ok(importsOf(read(page)).some((i) => /(AdminLayout|TeacherLayout)$/.test(i)), page);
    }
});

test('the old look uses none of the redesign shell', () => {
    const legacy = files(path.join(SRC, 'legacy'), /\.(js|jsx)$/);
    assert.ok(legacy.length >= 5, 'found the legacy files');
    for (const full of legacy) {
        // shell/systemPages is a pure helper (which home a 404 links to); the rest is the shell itself.
        const shellImports = importsOf(readFileSync(full, 'utf8'))
            .filter((i) => /component\/shell\//.test(i) && !/shell\/systemPages$/.test(i));
        assert.deepEqual(shellImports, [], rel(full));
    }
});

test('the old admin sidebar lists Analytics, after Courses', () => {
    const source = read('legacy/layout/LegacyAdminLayout.jsx');
    const courses = source.indexOf("name: 'Courses'");
    const analytics = source.indexOf("{ name: 'Analytics', href: '/admin-dashboard/analytics'");
    assert.ok(courses > 0, 'no Courses entry');
    assert.ok(analytics > courses, 'Analytics missing or before Courses');
});

test('dark mode belongs to the redesign: every dark rule is scoped to data-look="new"', () => {
    const css = read('app/globals.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const darkSelectors = [...css.matchAll(/([^{}]*data-theme[^{}]*)\{/g)].map((m) => m[1].trim());
    assert.ok(darkSelectors.length > 0, 'found the theme rules');
    for (const selector of darkSelectors) {
        for (const part of selector.split(',')) {
            assert.match(part, /\[data-look="new"\]/, `unscoped: ${part.trim()}`);
        }
    }
});
