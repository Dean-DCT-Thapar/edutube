// End-to-end check that shared links survive sign-in (?next=) and that guests get a
// Sign in entry point. Runs against a running app (frontend + backend + seed data):
//
//   BASE_URL=http://127.0.0.1:3000 STUDENT_EMAIL=... TEACHER_EMAIL=... PASSWORD=... \
//   COURSE_ID=1 CHAPTER=1 LECTURE=1 node test/e2e/login-next.mjs
//
// Needs playwright-core and a Chromium it can launch. Set PLAYWRIGHT_CORE to the package
// directory if it isn't installed here, and CHROMIUM_PATH to a browser binary if needed.
// Not part of `npm test` (that runs unit tests only).
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const env = (name, fallback) => {
    const value = process.env[name] ?? fallback;
    if (value === undefined) throw new Error(`${name} is not set`);
    return value;
};
const BASE = env('BASE_URL').replace(/\/$/, '');
const STUDENT = env('STUDENT_EMAIL');
const TEACHER = env('TEACHER_EMAIL');
const PASSWORD = env('PASSWORD');
const COURSE = env('COURSE_ID', '1');
const LECTURE_PATH = `/course_page/${COURSE}?chapter=${env('CHAPTER', '1')}&lecture=${env('LECTURE', '1')}`;
const OVERVIEW_PATH = `/course-overview/${COURSE}`;

const VIEWPORTS = {
    desktop: { viewport: { width: 1440, height: 900 } },
    phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

const here = (page) => {
    const url = new URL(page.url());
    return url.pathname + url.search;
};

async function signIn(page, email) {
    await page.locator('#email').fill(email);
    await page.locator('#password').fill(PASSWORD);
    await page.locator('form button[type="submit"]').click();
    await page.waitForURL((url) => url.pathname !== '/login', { timeout: 20000 });
}

async function freshLogin(browser, email, size = 'desktop') {
    const context = await browser.newContext({ ...VIEWPORTS[size], baseURL: BASE });
    const page = await context.newPage();
    await page.goto('/login');
    await signIn(page, email);
    return { context, page };
}

// Waits for client-side redirects to finish: the path stops changing for `quietMs`.
async function settle(page, quietMs = 2500, maxMs = 20000) {
    let last = here(page);
    let stableSince = Date.now();
    const start = Date.now();
    while (Date.now() - start < maxMs) {
        await page.waitForTimeout(250);
        const now = here(page);
        if (now !== last) {
            last = now;
            stableSince = Date.now();
        } else if (Date.now() - stableSince >= quietMs) {
            return now;
        }
    }
    throw new Error(`still redirecting after ${maxMs} ms (at ${here(page)})`);
}

const results = [];
async function check(name, fn) {
    try {
        await fn();
        results.push({ name, ok: true });
        console.log(`ok   ${name}`);
    } catch (error) {
        results.push({ name, ok: false });
        console.log(`FAIL ${name}\n     ${String(error.message).split('\n').join('\n     ')}`);
    }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

for (const size of Object.keys(VIEWPORTS)) {
    await check(`[${size}] A: guest on a shared lecture sees Sign in, no Profile or Log Out, and returns after sign-in`, async () => {
        const context = await browser.newContext({ ...VIEWPORTS[size], baseURL: BASE });
        const page = await context.newPage();
        await page.goto(LECTURE_PATH);
        const signInLink = page.locator('header a', { hasText: 'Sign in' });
        await signInLink.waitFor({ state: 'visible', timeout: 15000 });
        assert.equal(await page.locator('a[href="/profile"]').count(), 0, 'guest chrome links to /profile');
        assert.equal(await page.getByText('Log Out', { exact: true }).count(), 0, 'guest chrome shows Log Out');
        assert.equal(await page.locator('[title="Log Out"]').count(), 0, 'guest chrome shows the Log Out icon');
        await signInLink.click();
        await page.waitForURL((url) => url.pathname === '/login', { timeout: 15000 });
        assert.equal(new URL(page.url()).searchParams.get('next'), LECTURE_PATH);
        await signIn(page, STUDENT);
        assert.equal(await settle(page), LECTURE_PATH);
        await context.close();
    });
}

await check('C: Enroll as a guest, then sign in from a new tab, lands back on the course', async () => {
    const context = await browser.newContext({ ...VIEWPORTS.desktop, baseURL: BASE });
    const page = await context.newPage();
    await page.goto(OVERVIEW_PATH);
    await page.getByRole('button', { name: /enroll/i }).first().click({ timeout: 15000 });
    await page.waitForURL((url) => url.pathname === '/login', { timeout: 15000 });
    const loginUrl = page.url();
    assert.equal(new URL(loginUrl).searchParams.get('next'), OVERVIEW_PATH);
    const tab = await context.newPage();
    await tab.goto(loginUrl);
    await signIn(tab, STUDENT);
    assert.equal(await settle(tab), OVERVIEW_PATH);
    await context.close();
});

await check('guest opening a private page (/profile) returns to it after sign-in', async () => {
    const context = await browser.newContext({ ...VIEWPORTS.desktop, baseURL: BASE });
    const page = await context.newPage();
    await page.goto('/profile');
    await page.waitForURL((url) => url.pathname === '/login', { timeout: 15000 });
    assert.equal(new URL(page.url()).searchParams.get('next'), '/profile');
    await signIn(page, STUDENT);
    assert.equal(await settle(page), '/profile');
    await context.close();
});

await check('signed-in user opening /login?next=<lecture> goes straight there', async () => {
    const { context, page } = await freshLogin(browser, STUDENT);
    await page.goto(`/login?next=${encodeURIComponent(LECTURE_PATH)}`);
    assert.equal(await settle(page), LECTURE_PATH);
    await context.close();
});

await check('next= never leaves the site', async () => {
    const { context, page } = await freshLogin(browser, STUDENT);
    for (const next of ['//evil.example/x', 'https://evil.example/x', '/\\evil.example', 'javascript:alert(1)']) {
        await page.goto(`/login?next=${encodeURIComponent(next)}`);
        const landed = new URL(page.url());
        await settle(page);
        assert.equal(new URL(page.url()).origin, new URL(BASE).origin, `left the site for next=${next}`);
        assert.equal(here(page), '/dashboard', `next=${next} (started at ${landed.pathname})`);
    }
    await context.close();
});

await check('D: signed-in teacher opening / lands on the teacher dashboard', async () => {
    const { context, page } = await freshLogin(browser, TEACHER);
    const visited = [];
    page.on('framenavigated', (frame) => {
        if (frame === page.mainFrame()) visited.push(new URL(frame.url()).pathname);
    });
    await page.goto('/');
    assert.equal(await settle(page), '/teacher-dashboard');
    assert.ok(!visited.includes('/login') && !visited.includes('/dashboard'), `went via ${visited.join(' > ')}`);
    await context.close();
});

await check('teacher with next=/dashboard ends on /teacher-dashboard, no login loop', async () => {
    const context = await browser.newContext({ ...VIEWPORTS.desktop, baseURL: BASE });
    const page = await context.newPage();
    await page.goto('/login?next=%2Fdashboard');
    await signIn(page, TEACHER);
    assert.equal(await settle(page, 4000), '/teacher-dashboard');
    await context.close();
});

await check('F6: a failing get-user-data keeps the student on /dashboard (no login loop)', async () => {
    const { context, page } = await freshLogin(browser, STUDENT);
    await page.route('**/api/get-user-data', (route) =>
        route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"boom"}' }));
    const visited = [];
    page.on('framenavigated', (frame) => {
        if (frame === page.mainFrame()) visited.push(new URL(frame.url()).pathname);
    });
    await page.goto('/dashboard');
    await page.waitForTimeout(8000);
    assert.deepEqual(visited.filter((path) => path !== '/dashboard'), [], 'left /dashboard');
    await context.close();
});

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
