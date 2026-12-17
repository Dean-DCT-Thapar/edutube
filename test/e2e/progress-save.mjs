// End-to-end check that the lecture player saves progress reliably and reopens at the saved
// second (audit item 7, task R2). Runs the built app (`next start`) against the fake backend
// (test/helpers/fakeBackend.mjs), as a signed-in student, with YouTube replaced by a fake
// `YT.Player` whose time the script controls (Playwright's clock drives the page's timers).
//
//   npm run build && PORT=3000 node test/e2e/progress-save.mjs
//
// It starts the fake backend and `next start -p $PORT` itself. To use an app that is already
// running instead, start it with BACKEND_URL=http://127.0.0.1:$FAKE_BACKEND_PORT and pass
// BASE_URL and FAKE_BACKEND_PORT. SHOTS_DIR: save a screenshot of each step there.
// Needs playwright-core (PLAYWRIGHT_CORE, see login-next.mjs). Not part of `npm test`.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFakeBackend } from '../helpers/fakeBackend.mjs';
import { SAVE_EVERY_MS } from '../../src/utils/watchSaver.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const APP_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const SHOTS = process.env.SHOTS_DIR || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

// The course: one chapter, lectures 1.1 and 1.2 (ten minutes each), so Next keeps the player mounted.
const COURSE = 1;
const LENGTH = 600;
const LECTURES = [
    { lecture_id: 101, lecture_number: 1, lecture_title: 'Lecture one', video: 'AAAAAAAAAAA' },
    { lecture_id: 102, lecture_number: 2, lecture_title: 'Lecture two', video: 'BBBBBBBBBBB' },
];
const COURSE_CONTENT = [{
    chapter_number: 1,
    chapter_name: 'Basics',
    course_name: 'Progress course',
    instructor_name: 'Demo teacher',
    lectures: LECTURES.map(({ video, ...lecture }) => ({
        ...lecture,
        lecture_path: `https://www.youtube.com/watch?v=${video}`,
        description: 'A lecture.',
        duration: LENGTH,
    })),
}];

// What the fake backend keeps: the saves it received, and per lecture what the real one keeps
// (progress never goes down; current_time as sent).
const saves = [];
const rows = new Map();
const backend = await startFakeBackend({
    port: Number(process.env.FAKE_BACKEND_PORT || 0),
    extra: (req, body) => {
        const url = new URL(req.url, 'http://x');
        if (req.method === 'POST' && url.pathname === '/watch-history') {
            saves.push({ ...body, at: Date.now() });
            const row = rows.get(body.lecture_id) || { progress: 0, current_time: 0 };
            rows.set(body.lecture_id, {
                progress: Math.max(row.progress, body.progress),
                current_time: body.current_time ?? row.current_time,
            });
            return [200, { message: 'saved' }];
        }
        const progress = /^\/getVideoProgress\/(\d+)$/.exec(url.pathname);
        if (req.method === 'GET' && progress) {
            return [200, rows.get(Number(progress[1])) || { progress: 0, current_time: 0 }];
        }
        if (req.method === 'GET' && url.pathname === `/api/courses/${COURSE}`) return [200, COURSE_CONTENT];
        if (req.method === 'GET' && url.pathname === '/get-user-data') {
            return [200, { name: 'Demo student', email: 'student@example.com', enrolled_courses: [] }];
        }
        return undefined;
    },
});

let app = null;
let BASE = process.env.BASE_URL?.replace(/\/$/, '');
if (!BASE) {
    const port = process.env.PORT || '3000';
    BASE = `http://127.0.0.1:${port}`;
    app = spawn(path.join(APP_DIR, 'node_modules/.bin/next'), ['start', '-p', port, '-H', '127.0.0.1'], {
        cwd: APP_DIR,
        env: { ...process.env, BACKEND_URL: backend.url, NODE_ENV: 'production' },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    app.stdout.on('data', (chunk) => { output += chunk; });
    app.stderr.on('data', (chunk) => { output += chunk; });
    await waitFor(() => /Ready in|started server/i.test(output), 60000, () => `next start did not start:\n${output}`);
}

/** Waits (real time) until `test()` is true. */
async function waitFor(test, ms, message) {
    const until = Date.now() + ms;
    while (Date.now() < until) {
        if (await test()) return;
        await new Promise((r) => setTimeout(r, 100));
    }
    throw new Error(typeof message === 'function' ? message() : message);
}

const savesFor = (id) => saves.filter((s) => s.lecture_id === id);
const describe = () => JSON.stringify(saves.map(({ at, ...s }) => s));

// The fake IFrame API: one YT.Player per lecture, its time running on the page's (fake) clock.
const FAKE_IFRAME_API = `(() => {
  const yt = window.__yt = { players: [], seeks: [], length: ${LENGTH} };
  class Player {
    constructor(el, opts) {
      this.videoId = opts.videoId;
      this.events = opts.events || {};
      this.state = -1;
      this.base = 0;
      this.since = 0;
      const host = typeof el === 'string' ? document.getElementById(el) : el;
      this.frame = document.createElement('div');
      this.frame.setAttribute('data-fake-youtube', opts.videoId);
      this.frame.style.cssText = 'width:100%;height:100%;background:#123;color:#fff;display:flex;align-items:center;justify-content:center';
      this.frame.textContent = 'Fake player ' + opts.videoId;
      host.appendChild(this.frame);
      yt.players.push(this);
      setTimeout(() => { this.state = 5; this.emit('onReady'); }, 0);
    }
    emit(name, data) { this.events[name] && this.events[name]({ target: this, data }); }
    getCurrentTime() {
      if (this.destroyed) throw new Error('destroyed');
      return this.state === 1 ? Math.min(yt.length, this.base + (Date.now() - this.since) / 1000) : this.base;
    }
    getDuration() { return yt.length; }
    getPlayerState() { return this.state; }
    getIframe() { return this.frame; }
    seekTo(second) { yt.seeks.push({ videoId: this.videoId, second }); this.base = second; this.since = Date.now(); }
    playVideo() { this.base = this.getCurrentTime(); this.since = Date.now(); this.state = 1; this.emit('onStateChange', 1); }
    pauseVideo() { this.base = this.getCurrentTime(); this.state = 2; this.emit('onStateChange', 2); }
    end() { this.base = yt.length; this.state = 0; this.emit('onStateChange', 0); }
    destroy() { this.destroyed = true; this.frame.remove(); }
  }
  yt.current = () => yt.players.filter((p) => !p.destroyed).pop();
  window.YT = { Player, PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } };
  if (window.onYouTubeIframeAPIReady) window.onYouTubeIframeAPIReady();
})();`;

const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: (process.env.CHROMIUM_ARGS || '').split('\n').filter(Boolean),
});
const context = await browser.newContext({ baseURL: BASE, viewport: { width: 1366, height: 900 } });
await context.addCookies([{ name: 'accessToken', value: backend.issue('student'), url: BASE }]);
await context.route('**/www.youtube.com/iframe_api*', (route) => route.fulfill({
    status: 200, contentType: 'text/javascript', body: FAKE_IFRAME_API,
}));

const lecturePath = (n) => `/course_page/${COURSE}?chapter=1&lecture=${n}`;

/** Opens a lecture with a controllable clock; resolves once its player is ready and its saved second was read. */
async function openLecture(n) {
    const page = await context.newPage();
    await page.clock.install();
    const progressReads = backend.calls.filter((c) => c === `GET /getVideoProgress/${LECTURES[n - 1].lecture_id}`).length;
    await page.goto(lecturePath(n));
    await page.locator(`[data-fake-youtube="${LECTURES[n - 1].video}"]`).waitFor({ timeout: 30000 });
    await waitFor(
        () => backend.calls.filter((c) => c === `GET /getVideoProgress/${LECTURES[n - 1].lecture_id}`).length > progressReads,
        15000,
        'the player did not ask for the saved second',
    );
    await page.clock.runFor(1000); // let the resume decision run
    return page;
}
const player = (page, action) => page.evaluate((a) => window.__yt.current()[a](), action);
const seeks = (page) => page.evaluate(() => window.__yt.seeks);
const time = (page) => page.evaluate(() => window.__yt.current().getCurrentTime());

async function snap(page, name) {
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
}

const results = [];
async function check(name, fn) {
    try {
        await fn();
        results.push({ name, ok: true });
        console.log(`ok   ${name}`);
    } catch (error) {
        results.push({ name, ok: false });
        console.log(`FAIL ${name}\n     ${String(error.message).split('\n').join('\n     ')}\n     saves: ${describe()}`);
    }
}

const ONE = LECTURES[0].lecture_id;
let page;
let lastSecond = 0;

try {
    await check('1. playing 40 s saves at least twice', async () => {
        page = await openLecture(1);
        assert.deepEqual(await seeks(page), [], 'nothing saved yet, so no seek');
        await player(page, 'playVideo');
        await page.clock.runFor(40_000);
        await waitFor(() => savesFor(ONE).length >= 2, 10000, 'fewer than two saves');
        const [first, second] = savesFor(ONE);
        assert.equal(first.current_time, SAVE_EVERY_MS / 1000);
        assert.equal(second.current_time, (2 * SAVE_EVERY_MS) / 1000);
        assert.equal(first.duration, LENGTH);
        assert.equal(first.progress, Math.round((first.current_time / LENGTH) * 100));
        await snap(page, '1-playing');
    });

    await check('2. pause saves once, at the paused second', async () => {
        const before = savesFor(ONE).length;
        await player(page, 'pauseVideo');
        await waitFor(() => savesFor(ONE).length > before, 10000, 'no save on pause');
        await page.clock.runFor(SAVE_EVERY_MS * 2);
        await new Promise((r) => setTimeout(r, 500));
        const after = savesFor(ONE).slice(before);
        assert.equal(after.length, 1, `saves after pause: ${JSON.stringify(after)}`);
        assert.equal(after[0].current_time, 40);
    });

    await check('3. closing the page saves the last second', async () => {
        await player(page, 'playVideo');
        await page.clock.runFor(7000); // under the interval: only the close can save this
        lastSecond = Math.floor(await time(page));
        assert.equal(lastSecond, 47);
        const before = savesFor(ONE).length;
        await page.close({ runBeforeUnload: true });
        await waitFor(() => savesFor(ONE).slice(before).some((s) => s.current_time === lastSecond), 10000, 'no save on close');
    });

    await check('4. reopening seeks to the saved second', async () => {
        page = await openLecture(1);
        await waitFor(async () => (await seeks(page)).length > 0, 10000, 'no seek');
        assert.deepEqual(await seeks(page), [{ videoId: LECTURES[0].video, second: lastSecond }]);
        await snap(page, '4-resumed');
    });

    await check('5. playing to the end saves 100 at the length', async () => {
        await player(page, 'playVideo');
        await page.clock.runFor(2000);
        await player(page, 'end');
        await waitFor(() => savesFor(ONE).some((s) => s.progress === 100), 10000, 'no save at the end');
        const last = savesFor(ONE).at(-1);
        assert.equal(last.progress, 100);
        assert.equal(last.current_time, LENGTH);
        await page.close();
    });

    await check('6. reopening a finished lecture starts at 0', async () => {
        page = await openLecture(1);
        await page.clock.runFor(2000);
        assert.deepEqual(await seeks(page), [], 'it sought');
        assert.equal(await time(page), 0);
    });

    await check('7. Next saves the previous lecture', async () => {
        await player(page, 'playVideo');
        await page.clock.runFor(20_000);
        const second = Math.floor(await time(page));
        const before = savesFor(ONE).length;
        await page.getByRole('link', { name: /^Next/ }).first().click();
        await page.waitForURL((url) => url.searchParams.get('lecture') === '2', { timeout: 15000 });
        await page.locator(`[data-fake-youtube="${LECTURES[1].video}"]`).waitFor({ timeout: 15000 });
        await waitFor(() => savesFor(ONE).length > before, 10000, `no save of lecture 1 after Next`);
        assert.equal(savesFor(ONE).at(-1).current_time, second);
        assert.equal(savesFor(LECTURES[1].lecture_id).length, 0, 'saved the new lecture instead');
        await snap(page, '7-next');
    });

    await check('8. a guest: no progress asked for, nothing saved', async () => {
        const guest = await browser.newContext({ baseURL: BASE, viewport: { width: 1366, height: 900 } });
        await guest.route('**/www.youtube.com/iframe_api*', (route) => route.fulfill({
            status: 200, contentType: 'text/javascript', body: FAKE_IFRAME_API,
        }));
        const guestPage = await guest.newPage();
        const asked = [];
        guestPage.on('request', (request) => {
            const url = new URL(request.url());
            if (url.pathname.startsWith('/api/watch-history')) asked.push(`${request.method()} ${url.pathname}`);
        });
        await guestPage.clock.install();
        await guestPage.goto(lecturePath(1));
        await guestPage.locator(`[data-fake-youtube="${LECTURES[0].video}"]`).waitFor({ timeout: 30000 });
        // Let the sign-in check (verify-auth, then a refused refresh) finish before playing.
        await guestPage.waitForLoadState('networkidle');
        await guestPage.clock.runFor(1000);
        await player(guestPage, 'playVideo');
        await guestPage.clock.runFor(SAVE_EVERY_MS * 2);
        await player(guestPage, 'pauseVideo');
        await guestPage.close({ runBeforeUnload: true });
        await new Promise((r) => setTimeout(r, 1500));
        assert.deepEqual(asked, [], 'the guest asked for or sent progress');
        await guest.close();
    });
} finally {
    await browser.close();
    if (app) app.kill('SIGTERM');
    await backend.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
