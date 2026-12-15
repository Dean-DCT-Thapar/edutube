// End-to-end check for the broken states of audit item 4, against a running app (frontend +
// backend + seed data, plus the two extras below):
//
//   BASE_URL=http://127.0.0.1:3000 ADMIN_EMAIL=... STUDENT_EMAIL=... PASSWORD=... \
//   EMPTY_COURSE_ID=3 [COURSE_ID=1] [SHORT_LINK=1/2] [TIMESTAMP_LINK=2/1] [SHOTS_DIR=dir] \
//   node test/e2e/broken-states.mjs
//
// The data it expects besides the seed:
//   - EMPTY_COURSE_ID: a course instance with no chapters.
//   - SHORT_LINK (chapter/lecture of COURSE_ID): a lecture whose link is https://youtu.be/<id>.
//   - TIMESTAMP_LINK: a lecture whose link is https://www.youtube.com/watch?v=<id>&t=30.
// SHOTS_DIR: also save phone and desktop screenshots of each state there.
// CHROMIUM_ARGS: extra browser flags, one per line (e.g. a --host-resolver-rules mapping).
// IGNORE_HTTPS_ERRORS=1: accept a self-signed certificate (the app's cookies are Secure, so a
// stack behind a proxy is reached over TLS).
// Needs playwright-core (PLAYWRIGHT_CORE, see login-next.mjs). Not part of `npm test`.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const env = (name, fallback) => {
    const value = process.env[name] ?? fallback;
    if (value === undefined) throw new Error(`${name} is not set`);
    return value;
};
const BASE = env('BASE_URL').replace(/\/$/, '');
const ADMIN = env('ADMIN_EMAIL');
const STUDENT = env('STUDENT_EMAIL');
const PASSWORD = env('PASSWORD');
const COURSE = env('COURSE_ID', '1');
const EMPTY = env('EMPTY_COURSE_ID');
const [SHORT_CH, SHORT_LEC] = env('SHORT_LINK', '1/2').split('/');
const [STAMP_CH, STAMP_LEC] = env('TIMESTAMP_LINK', '2/1').split('/');
const SHOTS = process.env.SHOTS_DIR || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const VIEWPORTS = {
    desktop: { viewport: { width: 1440, height: 900 } },
    phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
const SIZES = SHOTS ? ['phone', 'desktop'] : ['desktop'];

const lecturePath = (chapter, lecture) => `/course_page/${COURSE}?chapter=${chapter}&lecture=${lecture}`;
const here = (page) => {
    const url = new URL(page.url());
    return url.pathname + url.search;
};

async function snap(page, view, size, suffix = '') {
    if (!SHOTS) return;
    await page.waitForTimeout(600);
    const name = `${view}${suffix}-${size}.png`;
    await page.screenshot({ path: path.join(SHOTS, name) });
}

let lastPage = null;
async function newPage(browser, size, options = {}) {
    const context = await browser.newContext({
        ...VIEWPORTS[size],
        baseURL: BASE,
        ignoreHTTPSErrors: process.env.IGNORE_HTTPS_ERRORS === '1',
        ...options,
    });
    lastPage = await context.newPage();
    return { context, page: lastPage };
}

async function signedIn(browser, email, size, options) {
    const { context, page } = await newPage(browser, size, options);
    await page.goto('/login');
    await page.locator('#email').fill(email);
    await page.locator('#password').fill(PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL((url) => url.pathname !== '/login', { timeout: 20000 });
    return { context, page };
}

/** The YouTube embed's src, once the player has put its iframe in. */
async function embedSrc(page) {
    const frame = page.locator('iframe[src*="youtube"]').first();
    await frame.waitFor({ state: 'attached', timeout: 20000 });
    return frame.getAttribute('src');
}

async function noCrash(page) {
    assert.equal(await page.getByText('Application error', { exact: false }).count(), 0, 'the page crashed');
}

const results = [];
// `shot`: the screenshot name for the state the check leaves (on failure too: the "before" shot).
async function check(name, fn, shot) {
    lastPage = null;
    try {
        await fn();
        results.push({ name, ok: true });
        console.log(`ok   ${name}`);
    } catch (error) {
        results.push({ name, ok: false });
        if (SHOTS && shot && lastPage && !lastPage.isClosed()) {
            await lastPage.screenshot({ path: path.join(SHOTS, `${shot}.png`) }).catch(() => {});
        }
        console.log(`FAIL ${name}\n     ${String(error.message).split('\n').join('\n     ')}`);
    }
}

const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: (process.env.CHROMIUM_ARGS || '').split('\n').filter(Boolean),
});

for (const size of SIZES) {
    await check(`[${size}] F2: a course with no chapters shows "No lectures yet" on the lecture page`, async () => {
        const { context, page } = await newPage(browser, size);
        await page.goto(`/course_page/${EMPTY}?chapter=1&lecture=1`);
        await page.getByText('No lectures yet').first().waitFor({ timeout: 15000 });
        await noCrash(page);
        await snap(page, 'empty-course-page', size);
        await context.close();
    }, `empty-course-page-${size}`);

    await check(`[${size}] F2: its overview says so too, with no Start button`, async () => {
        const { context, page } = await newPage(browser, size);
        await page.goto(`/course-overview/${EMPTY}`);
        await page.getByText('No lectures yet').first().waitFor({ timeout: 15000 });
        assert.equal(await page.getByText('Course not found').count(), 0, 'says the course does not exist');
        assert.equal(await page.getByRole('button', { name: /start|continue/i }).count(), 0, 'offers Start');
        await snap(page, 'empty-course-overview', size);
        await context.close();
    }, `empty-course-overview-${size}`);

    await check(`[${size}] F2: a course that does not exist is the 404 page`, async () => {
        const { context, page } = await newPage(browser, size);
        await page.goto('/course_page/999999?chapter=1&lecture=1');
        await page.getByText('Page not found').first().waitFor({ timeout: 15000 });
        await snap(page, 'missing-course', size);
        await context.close();
    }, `missing-course-${size}`);

    await check(`[${size}] F3: a youtu.be lecture plays`, async () => {
        const { context, page } = await newPage(browser, size);
        await page.goto(lecturePath(SHORT_CH, SHORT_LEC));
        const src = await embedSrc(page);
        assert.match(src, /\/embed\/[A-Za-z0-9_-]{11}\?/, `embed src ${src}`);
        assert.equal(await page.getByText('Missing required data').count(), 0);
        await snap(page, 'youtu-be-lecture', size);
        await context.close();
    }, `youtu-be-lecture-${size}`);

    await check(`[${size}] F3: a watch?v=…&t=30 lecture plays the right video`, async () => {
        const { context, page } = await newPage(browser, size);
        await page.goto(lecturePath(STAMP_CH, STAMP_LEC));
        const src = await embedSrc(page);
        assert.match(src, /\/embed\/[A-Za-z0-9_-]{11}\?/, `embed src ${src}`);
        await context.close();
    });

    await check(`[${size}] F5: a guest's search on Browse finds the seed lecture`, async () => {
        const { context, page } = await newPage(browser, size);
        await page.goto('/browse?q=Loops');
        await page.getByText('If Statements and Loops').first().waitFor({ timeout: 20000 });
        assert.equal(await page.getByText('Search failed').count(), 0, 'toast: Search failed');
        await snap(page, 'guest-search', size);
        await context.close();
    }, `guest-search-${size}`);

    await check(`[${size}] /search?q= opens Browse with the query`, async () => {
        const { context, page } = await newPage(browser, size);
        await page.goto('/search?q=Loops');
        await page.waitForURL((url) => url.pathname === '/browse', { timeout: 15000 });
        assert.equal(new URL(page.url()).searchParams.get('q'), 'Loops');
        await context.close();
    });

    for (const scheme of SHOTS ? ['light', 'dark'] : ['light']) {
        await check(`[${size}/${scheme}] an unknown page is a 404 in the app shell, with a way back`, async () => {
            const { context, page } = await newPage(browser, size, { colorScheme: scheme });
            const response = await page.goto('/no-such-page');
            assert.equal(response.status(), 404);
            await page.getByText('Page not found').first().waitFor({ timeout: 15000 });
            assert.ok(await page.locator('.a-shell').count(), 'no app shell');
            assert.ok(await page.locator('main a[href="/browse"]').count(), 'no link to Browse');
            await snap(page, 'not-found', size, scheme === 'dark' ? '-dark' : '');
            await context.close();
        }, `not-found-${size}${scheme === 'dark' ? '-dark' : ''}`);
    }

    await check(`[${size}] a page that throws shows the error screen with Try again`, async () => {
        const { context, page } = await newPage(browser, size);
        // A course payload the page can't render (lectures missing) makes it throw.
        await page.route(`**/api/courses/${COURSE}`, (route) => route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([{ chapter_number: 1, chapter_name: 'x', lectures: null }]),
        }));
        await page.goto(`/course_page/${COURSE}`);
        await page.getByText('Something went wrong').first().waitFor({ timeout: 15000 });
        assert.ok(await page.getByRole('button', { name: 'Try again' }).count(), 'no Try again');
        await snap(page, 'error-screen', size);
        await context.close();
    }, `error-screen-${size}`);

    await check(`[${size}] a slow page shows the loading screen`, async () => {
        const { context, page } = await newPage(browser, size);
        // Hold the next page's server response (not its prefetch), so the loading screen can show.
        await page.route(`**/course-overview/${COURSE}*`, async (route) => {
            const headers = route.request().headers();
            if (headers.rsc && !headers['next-router-prefetch']) await new Promise((r) => setTimeout(r, 4000));
            await route.continue();
        });
        await page.goto('/browse');
        const link = page.locator(`a[href="/course-overview/${COURSE}"]`).first();
        await link.waitFor({ timeout: 20000 });
        await page.waitForLoadState('networkidle');
        await link.click();
        await page.locator('[aria-busy="true"]').first().waitFor({ timeout: 3500 });
        await snap(page, 'loading', size);
        await context.close();
    }, `loading-${size}`);

    await check(`[${size}] admin: Enhanced Lectures (an empty page) is a 404, not a crash`, async () => {
        const { context, page } = await signedIn(browser, ADMIN, size);
        await page.goto('/admin-dashboard/enhanced-lectures');
        await page.getByText('Page not found').first().waitFor({ timeout: 15000 });
        await noCrash(page);
        await snap(page, 'enhanced-lectures', size);
        await context.close();
    }, `enhanced-lectures-${size}`);

    await check(`[${size}] admin: Profile (a placeholder) opens Settings`, async () => {
        const { context, page } = await signedIn(browser, ADMIN, size);
        await page.goto('/admin-dashboard/profile');
        await page.waitForURL((url) => url.pathname === '/admin-dashboard/settings', { timeout: 15000 });
        assert.equal(await page.getByText('email endpoint').count(), 0);
        await snap(page, 'admin-profile', size);
        await context.close();
    }, `admin-profile-${size}`);

    await check(`[${size}] change password accepts a 6-character password`, async () => {
        const { context, page } = await signedIn(browser, STUDENT, size);
        let sent = null;
        // Stubbed: the demo student's password must not really change.
        await page.route('**/api/change-password', (route) => {
            sent = route.request().postDataJSON();
            return route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":200}' });
        });
        await page.goto('/confirmPassword');
        await page.locator('#oldPassword').fill(PASSWORD);
        await page.locator('#newPassword').fill('abc123');
        await page.locator('#confirmPassword').fill('abc123');
        await page.locator('form button[type="submit"]').click();
        await page.waitForTimeout(1500);
        assert.ok(sent, 'the form refused a 6-character password');
        assert.equal(sent.newPassword, 'abc123');
        await snap(page, 'change-password', size);
        await context.close();
    }, `change-password-${size}`);

    await check(`[${size}] F6: a failing get-user-data keeps the student on /dashboard (no /login loop)`, async () => {
        const { context, page } = await signedIn(browser, STUDENT, size);
        const visited = [];
        page.on('framenavigated', (frame) => {
            if (frame === page.mainFrame()) visited.push(new URL(frame.url()).pathname);
        });
        await page.route('**/api/get-user-data', (route) => route.fulfill({
            status: 500, contentType: 'application/json', body: '{"message":"Server error"}',
        }));
        await page.goto('/dashboard');
        await page.waitForTimeout(5000);
        assert.equal(new URL(page.url()).pathname, '/dashboard');
        assert.ok(!visited.includes('/login'), `went through ${visited.join(' -> ')}`);
        await snap(page, 'dashboard-user-data-fails', size);
        await context.close();
    }, `dashboard-user-data-fails-${size}`);
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
