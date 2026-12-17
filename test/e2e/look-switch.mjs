// End-to-end check for the look switch (src/utils/look.js), against the production build: runs
// `next start` twice, with EDUTUBE_REDESIGN off and on, behind a fake backend (auth only), and
// opens the student, teacher, admin and system pages as each role.
//
//   npx next build && node test/e2e/look-switch.mjs
//
// E2E_PORT: the port for `next start` (default 3100). LOOKS: which to run (default "off,on").
// SHOTS_DIR: also save phone and desktop screenshots of each page there.
// Needs playwright-core (PLAYWRIGHT_CORE, see login-next.mjs) and CHROMIUM_PATH if Playwright's
// own browser is not installed. Not part of `npm test`. Exits 1 if any check fails.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFakeBackend } from '../helpers/fakeBackend.mjs';
import { analyticsFixture } from '../fixtures/adminAnalytics.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const PORT = Number(process.env.E2E_PORT || 3100);
const BASE = `http://127.0.0.1:${PORT}`;
const LOOKS = (process.env.LOOKS || 'off,on').split(',').map((s) => s.trim()).filter(Boolean);
const SHOTS = process.env.SHOTS_DIR || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const VIEWPORTS = {
    desktop: { viewport: { width: 1366, height: 768 } },
    phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

const STUDENT_PAGES = ['/dashboard', '/browse', '/teachers', '/watchHistory', '/profile', '/confirmPassword'];
const TEACHER_PAGES = ['/teacher-dashboard', '/teacher-dashboard/instances'];
const ADMIN_PAGES = ['/admin-dashboard', '/admin-dashboard/users', '/admin-dashboard/analytics'];

async function startApp(look, backendUrl) {
    const child = spawn(path.join(ROOT, 'node_modules/.bin/next'), ['start', '-p', String(PORT), '-H', '127.0.0.1'], {
        cwd: ROOT,
        env: { ...process.env, EDUTUBE_REDESIGN: look, BACKEND_URL: backendUrl, NODE_ENV: 'production' },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    let log = '';
    child.stdout.on('data', (chunk) => { log += chunk; });
    child.stderr.on('data', (chunk) => { log += chunk; });
    const deadline = Date.now() + 60000;
    for (;;) {
        if (child.exitCode !== null) throw new Error(`next start exited:\n${log}`);
        try {
            const res = await fetch(`${BASE}/browse`);
            if (res.ok) break;
        } catch { /* not up yet */ }
        if (Date.now() > deadline) throw new Error(`next start did not come up:\n${log}`);
        await new Promise((r) => setTimeout(r, 500));
    }
    return {
        stop: () => new Promise((resolve) => {
            child.once('exit', resolve);
            child.kill('SIGTERM');
        }),
    };
}

const results = [];
async function check(name, fn) {
    try {
        await fn();
        results.push(true);
        console.log(`ok   ${name}`);
    } catch (error) {
        results.push(false);
        console.log(`FAIL ${name}\n     ${String(error.message).split('\n').join('\n     ')}`);
    }
}

const backend = await startFakeBackend();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

/** A browser context signed in as `role` (or a guest), with the analytics endpoint stubbed. */
async function contextFor(role, size) {
    const context = await browser.newContext({ ...VIEWPORTS[size], baseURL: BASE });
    if (role) {
        const token = role === 'admin' ? 'adminToken' : 'accessToken';
        await context.addCookies([
            { name: token, value: backend.issue(role), url: BASE },
            { name: 'refreshToken', value: `refresh-${role}`, url: BASE },
        ]);
    }
    await context.route('**/api/admin/analytics/basic*', (route) => {
        const period = new URL(route.request().url()).searchParams.get('period') || '30d';
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(analyticsFixture(period)) });
    });
    return context;
}

async function open(context, url) {
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForLoadState('networkidle').catch(() => {});
    assert.equal(new URL(page.url()).pathname, url.split('?')[0], `ended on ${page.url()}`);
    assert.equal(await page.getByText('Application error', { exact: false }).count(), 0, 'the page crashed');
    return page;
}

async function snap(page, look, size, url) {
    if (!SHOTS) return;
    const name = (url.replace(/^\//, '').replace(/[/?=&]+/g, '-') || 'home');
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOTS, `${look}-${name}-${size}.png`) });
}

/** The page is in `look`: the redesign's shell, or the old frame and fonts with no shell. */
async function assertLook(page, look) {
    assert.equal(await page.locator('html').getAttribute('data-look'), look === 'on' ? 'new' : 'old');
    const shells = await page.locator('.a-shell').count();
    const bodyFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    if (look === 'on') {
        assert.ok(shells > 0, 'no redesign shell');
        assert.match(bodyFont, /Inter/, `body font ${bodyFont}`);
    } else {
        assert.equal(shells, 0, 'the redesign shell is on the page');
        assert.match(bodyFont, /Poppins/, `body font ${bodyFont}`);
        assert.equal(await page.locator('html').getAttribute('data-theme'), null, 'a theme was set');
    }
}

for (const look of LOOKS) {
    const app = await startApp(look, backend.url);
    try {
        for (const size of SHOTS ? ['desktop', 'phone'] : ['desktop']) {
            for (const [role, pages] of [['student', STUDENT_PAGES], ['teacher', TEACHER_PAGES], ['admin', ADMIN_PAGES]]) {
                const context = await contextFor(role, size);
                for (const url of pages) {
                    await check(`[${look}/${size}] ${role} ${url}`, async () => {
                        const page = await open(context, url);
                        await assertLook(page, look);
                        if (look !== 'on' && role === 'student') {
                            // The old sidebar: its nav lists the student pages.
                            assert.ok(await page.locator('aside nav a[href="/watchHistory"]').count(), 'no old sidebar');
                        }
                        if (look !== 'on' && role !== 'student') {
                            const nav = page.locator(`nav a[href="/${role}-dashboard"]`);
                            assert.ok(await nav.count(), `no old ${role} sidebar`);
                        }
                        await snap(page, look, size, url);
                        await page.close();
                    });
                }
                if (role === 'admin') {
                    await check(`[${look}/${size}] admin: Analytics is in the sidebar, lit, and draws its chart`, async () => {
                        const page = await open(context, '/admin-dashboard/analytics');
                        const link = page.locator('a[href="/admin-dashboard/analytics"]').first();
                        if (size === 'desktop' || look === 'on') {
                            assert.ok(await link.count(), 'no Analytics link');
                        }
                        await page.locator('svg[aria-label="Active students and sign-ins per day"]').waitFor({ timeout: 15000 });
                        if (look !== 'on' && size === 'desktop') {
                            // The old layout marks the current page's link (a filled background).
                            assert.match(await link.getAttribute('class'), /bg-/, 'Analytics is not marked current');
                            const color = await page.locator('h1, h2').first().evaluate((el) => getComputedStyle(el).color);
                            assert.notEqual(color, 'rgb(255, 255, 255)', 'white heading on the light page');
                        }
                        await page.close();
                    });
                }
                await context.close();
            }

            await check(`[${look}/${size}] an unknown page is the 404, in this look`, async () => {
                const context = await contextFor(null, size);
                const page = await context.newPage();
                const response = await page.goto('/no-such-page');
                assert.equal(response.status(), 404);
                await page.getByText('Page not found').first().waitFor({ timeout: 15000 });
                await assertLook(page, look);
                await snap(page, look, size, '/not-found');
                await context.close();
            });

            await check(`[${look}/${size}] a guest on Browse gets this look`, async () => {
                const context = await contextFor(null, size);
                const page = await open(context, '/browse');
                await assertLook(page, look);
                await context.close();
            });
        }
    } finally {
        await app.stop();
    }
}

await browser.close();
await backend.close();
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
