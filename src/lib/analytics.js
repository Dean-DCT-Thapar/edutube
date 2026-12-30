// The visit recorder: which pages are opened, how lectures are watched, on what kind of device.
// It goes to our own backend only, in batches, through /api/analytics/events. The backend's
// docs/analytics-events.md is the contract; it refuses a whole batch for one bad event, so
// record() leaves out anything the contract would refuse.
//
// Never sent: the address of a page (only its template, from ROUTES), names, tokens.
// Nothing here may disturb the page: every function the page calls swallows its own errors, and
// a batch that can't be delivered is dropped.
//
// createRecorder and createLectureTracker are pure (clock, storage and sender passed in; tested in
// test/analytics.test.mjs). The browser's one recorder is made at the bottom.

export const FLUSH_MS = 15_000;
export const HEARTBEAT_MS = 15_000;
/** After a 429 that doesn't say how long to wait. */
export const BACKOFF_MS = 60_000;
export const MAX_EVENTS = 50;
export const MAX_BYTES = 16 * 1024;
/** Events kept while they can't be sent; beyond this the oldest go. */
export const MAX_QUEUE = 300;

const URL_PATH = '/api/analytics/events';
const VISIT_KEY = 'edutube.visit';
const ENTRIES = ['shared_link', 'direct', 'internal'];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const MAX_ID = 2_147_483_647;
const MAX_SECONDS = 86_400;
const MAX_TERM = 200;
const MAX_RESULTS = 1_000_000;

/** Every page of the app (the test compares this with src/app). An address not here is never sent. */
export const ROUTES = [
    '/',
    '/admin-dashboard',
    '/admin-dashboard/analytics',
    '/admin-dashboard/cli-keys',
    '/admin-dashboard/course-instances',
    '/admin-dashboard/course-instances/[id]/chapters',
    '/admin-dashboard/course-instances/[id]/lectures',
    '/admin-dashboard/course-requests',
    '/admin-dashboard/course-requests/[id]',
    '/admin-dashboard/course-templates',
    '/admin-dashboard/monitoring',
    '/admin-dashboard/settings',
    '/admin-dashboard/teachers',
    '/admin-dashboard/users',
    '/browse',
    '/confirmPassword',
    '/course-overview/[id]',
    '/course_page/[id]',
    '/dashboard',
    '/login',
    '/mockups-analytics/[[...view]]', // Mockups. Matches no address: a visit is recorded as '/_not-found'.
    '/profile',
    '/teacher-dashboard',
    '/teacher-dashboard/course-requests',
    '/teacher-dashboard/course-requests/[id]',
    '/teacher-dashboard/course-requests/new',
    '/teacher-dashboard/instances',
    '/teacher-dashboard/instances/[id]',
    '/teacher-dashboard/settings',
    '/teacher/[id]',
    '/teachers',
    '/watchHistory',
];

/** The pages whose [id] is a course instance and which a link can be shared to. */
const COURSE_ROUTES = ['/course_page/[id]', '/course-overview/[id]'];

const quietly = (fn) => (...args) => {
    try {
        return fn(...args);
    } catch {
        return undefined;
    }
};

const wholeId = (value) => {
    const n = typeof value === 'string' ? Number(value) : value;
    return Number.isInteger(n) && n >= 1 && n <= MAX_ID ? n : undefined;
};

/** Seconds as the contract takes them, to a tenth; undefined when there is no usable value. */
const seconds = (value) => (
    typeof value === 'number' && value >= 0 && value <= MAX_SECONDS ? Math.round(value * 10) / 10 : undefined
);

/** A path as { route, course_instance_id? }: the page's template, never the path itself. */
export function routePlace(pathname) {
    const parts = String(pathname || '-').split('/').filter(Boolean);
    const matches = (route) => {
        const names = route.split('/').filter(Boolean);
        return names.length === parts.length && names.every((name, i) => name === parts[i] || name === '[id]');
    };
    const found = ROUTES.filter(matches);
    const route = found.find((r) => !r.includes('[')) ?? found[0];
    if (!route) return { route: '/_not-found' };
    const course = COURSE_ROUTES.includes(route) ? wholeId(parts[1]) : undefined;
    return course ? { route, course_instance_id: course } : { route };
}

/**
 * How a visit began. Until links carry ?ref=share, one that starts on a course or lecture page
 * and doesn't come from EduTube counts as opened from a shared link.
 */
export function entryKind({ pathname, search, referrer, host }) {
    if (new URLSearchParams(search || '').get('ref') === 'share') return 'shared_link';
    let from = null;
    try {
        from = new URL(referrer).host;
    } catch {
        // No referrer.
    }
    if (from && from === host) return 'internal';
    return COURSE_ROUTES.includes(routePlace(pathname).route) ? 'shared_link' : 'direct';
}

/** By the main pointer and the screen's short side; a laptop with a touch screen is a desktop. */
export function deviceKind({ coarse, touchPoints, width, height }) {
    if (!coarse || !touchPoints) return 'desktop';
    return Math.min(width, height) < 600 ? 'phone' : 'tablet';
}

/** A random UUID. crypto.randomUUID is missing on plain http, getRandomValues isn't. */
function randomId() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

/** The fields of an event beyond the common ones, or null when the contract would refuse it. */
function eventFields(kind, { lecture_id, pos, dur, term, results } = {}) {
    if (kind === 'page_view') return {};
    if (kind === 'search') {
        const text = typeof term === 'string' ? term.trim().slice(0, MAX_TERM) : '';
        if (!text || !Number.isInteger(results) || results < 0) return null;
        return { term: text, results: Math.min(results, MAX_RESULTS) };
    }
    const lecture = wholeId(lecture_id);
    if (!lecture) return null;
    if (kind === 'embed_error') return { lecture_id: lecture };
    // The player says 0 for a length it doesn't know yet. JSON.stringify leaves out undefined.
    return { lecture_id: lecture, pos: seconds(pos), dur: seconds(dur) || undefined };
}

/**
 * The queue of one browser tab.
 *
 * - `storage()` returns sessionStorage (it may throw: then the visit lasts as long as the page).
 * - `start`: { pathname, search, referrer, host } of the page the tab opened.
 * - `post(body)` resolves to { status, retryAfter? } (seconds), or rejects when there was no answer.
 * - `beacon(body)` returns whether the browser took it.
 */
export function createRecorder({ now, storage, start, device, post, beacon }) {
    let visit = null; // { id, entry }
    let queue = [];
    let sending = null; // the batch on its way: { body, tries }
    let waiting = null; // the batch to send again
    let quietUntil = 0; // the server asked for silence until then
    let lastPath = null;
    const leaveHooks = new Set();

    function setVisit(entry) {
        visit = { id: randomId(), entry };
        quietly(() => storage().setItem(VISIT_KEY, JSON.stringify(visit)))();
        return visit;
    }

    /** This tab's visit: kept in sessionStorage, so a reload is the same visit with the same entry. */
    function currentVisit() {
        if (visit) return visit;
        const stored = quietly(() => JSON.parse(storage().getItem(VISIT_KEY)))();
        if (UUID.test(stored?.id) && ENTRIES.includes(stored.entry)) {
            visit = { id: stored.id, entry: stored.entry };
            return visit;
        }
        return setVisit(entryKind(start));
    }

    function record(kind, place, fields) {
        const extra = eventFields(kind, fields ?? undefined);
        if (!extra || !place?.route) return;
        queue.push({ t: now(), kind, ...place, ...extra, device, entry: currentVisit().entry });
        if (queue.length > MAX_QUEUE) queue.shift();
        // A batch that failed waits for the timer; don't hurry it.
        if (queue.length >= MAX_EVENTS && !waiting) flush();
    }

    /** Takes the next batch off the queue, as the request's body: at most MAX_EVENTS and MAX_BYTES. */
    function takeBody() {
        const events = [];
        let bytes = 100; // more than everything around the events
        while (queue.length && events.length < MAX_EVENTS) {
            const event = JSON.stringify(queue[0]);
            bytes += new TextEncoder().encode(event).length + 1;
            if (events.length && bytes > MAX_BYTES) break;
            events.push(event);
            queue.shift();
        }
        return `{"session_id":"${currentVisit().id}","events":[${events.join(',')}]}`;
    }

    function flush() {
        if (sending || now() < quietUntil || (!waiting && !queue.length)) return;
        const batch = waiting ?? { body: takeBody(), tries: 0 };
        waiting = null;
        sending = batch;
        let answer;
        try {
            answer = Promise.resolve(post(batch.body));
        } catch (error) {
            answer = Promise.reject(error);
        }
        answer.then((a) => settle(batch, a), () => settle(batch, { status: 0 }));
    }

    function settle(batch, { status, retryAfter }) {
        if (sending !== batch) return; // that visit has ended
        sending = null;
        if (status === 429) {
            waiting = batch;
            quietUntil = now() + (retryAfter > 0 ? retryAfter * 1000 : BACKOFF_MS);
            return;
        }
        // Not stored, or no answer: once more, on the next flush. Anything else is final.
        if (status === 0 || status >= 500) {
            batch.tries += 1;
            if (batch.tries < 2) {
                waiting = batch;
                if (retryAfter > 0) quietUntil = now() + retryAfter * 1000;
                return;
            }
        }
        if (queue.length >= MAX_EVENTS) flush();
    }

    /** Lets the player say where it stopped, then hands everything unsent to `sendOne(body)`. */
    function sendRest(sendOne) {
        for (const hook of leaveHooks) quietly(hook)();
        if (now() < quietUntil) return;
        if (waiting) {
            const { body } = waiting;
            waiting = null;
            sendOne(body);
        }
        while (queue.length) sendOne(takeBody());
    }

    const postOnce = quietly((body) => {
        Promise.resolve(post(body)).catch(() => {});
    });

    return {
        record: quietly(record),
        flush: quietly(flush),
        /** A page is shown. The same path again is the same view, unless `again` (back from the browser's cache). */
        pageView: quietly((pathname, { again = false } = {}) => {
            if (!pathname || (pathname === lastPath && !again)) return;
            lastPath = pathname;
            record('page_view', routePlace(pathname));
        }),
        /** Calls `hook` before the page or the visit ends. Returns the function that removes it. */
        onLeave(hook) {
            leaveHooks.add(hook);
            return () => leaveHooks.delete(hook);
        },
        /** The page goes away: a beacon outlives it. */
        leave: quietly(() => sendRest((body) => {
            if (!quietly(beacon)(body)) postOnce(body);
        })),
        /**
         * Call right before logging out, while the session can still say whose events these are.
         * What can't go now is dropped: later it would count as the next person's.
         */
        endVisit: quietly(() => {
            sendRest(postOnce);
            queue = [];
            waiting = null;
            sending = null;
            lastPath = null;
            setVisit('internal');
        }),
    };
}

/**
 * Turns one player's state changes and once-a-second poll into lecture events.
 * `record(kind, place, fields)` is the recorder's.
 */
export function createLectureTracker({ record, now }) {
    let place = null;
    let lecture = null;
    let known = {}; // { pos, dur }: the last ones the player gave
    let playing = false;
    let ended = false;
    let stalled = false; // buffering: still the same play, but not being watched
    let countedAt = 0; // the last lecture_play or heartbeat

    const send = (kind) => record(kind, place, { lecture_id: lecture, ...known });
    const observe = (pos, dur) => {
        if (typeof pos === 'number') known.pos = pos;
        if (dur > 0) known.dur = dur;
    };
    const stop = (kind) => {
        if (!playing) return;
        playing = false;
        send(kind);
    };

    const tracker = {
        /** The player shows this lecture, on this page. */
        open(id, pathname) {
            if (id === lecture) return;
            stop('lecture_pause');
            lecture = id;
            place = routePlace(pathname);
            known = {};
            ended = false;
        },
        observe,
        play(pos, dur) {
            observe(pos, dur);
            stalled = false;
            ended = false;
            // Back from a short stall. After a long one, start afresh: the time between would
            // count as watched.
            if (playing && now() - countedAt < 2 * HEARTBEAT_MS) return;
            playing = true;
            countedAt = now();
            send('lecture_play');
        },
        stall() {
            stalled = true;
        },
        pause(pos, dur) {
            observe(pos, dur);
            stop('lecture_pause');
        },
        end(dur) {
            if (ended) return;
            ended = true;
            observe(dur > 0 ? dur : known.dur, dur);
            playing = false;
            send('lecture_end');
        },
        tick(pos, dur) {
            observe(pos, dur);
            if (!playing || stalled || now() - countedAt < HEARTBEAT_MS) return;
            countedAt = now();
            send('lecture_heartbeat');
        },
        /** The player goes away, or the page does. */
        leave() {
            stop('lecture_pause');
        },
        /** The player could not show the video. */
        fail() {
            stop('lecture_pause');
            send('embed_error');
        },
    };
    for (const name of Object.keys(tracker)) tracker[name] = quietly(tracker[name]);
    return tracker;
}

// ---- The browser's recorder: one per page load, made when first used.

let shared = null;

function browserRecorder() {
    if (shared || typeof window === 'undefined') return shared;
    const { pathname, search, host } = window.location;
    shared = createRecorder({
        now: () => Date.now(),
        storage: () => window.sessionStorage,
        start: { pathname, search, host, referrer: document.referrer },
        device: deviceKind({
            coarse: window.matchMedia('(pointer: coarse)').matches,
            touchPoints: navigator.maxTouchPoints,
            width: window.screen.width,
            height: window.screen.height,
        }),
        // keepalive: a batch on its way when the page closes still arrives.
        post: (body) => fetch(URL_PATH, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: true,
        }).then((response) => ({ status: response.status, retryAfter: Number(response.headers.get('Retry-After')) })),
        // The backend refuses a beacon sent as plain text.
        beacon: (body) => navigator.sendBeacon(URL_PATH, new Blob([body], { type: 'application/json' })),
    });
    const { flush, leave, pageView: view } = shared;
    setInterval(flush, FLUSH_MS);
    // Phones often close a hidden page without a pagehide.
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flush();
    });
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) view(window.location.pathname, { again: true });
    });
    return shared;
}

export const pageView = quietly((pathname) => browserRecorder()?.pageView(pathname));
/** Sends what is waiting now, without ending the visit. */
export const flushVisit = quietly(() => browserRecorder()?.flush());
/** Call right before every request to /api/logout. */
export const endVisit = quietly(() => browserRecorder()?.endVisit());
export const onLeave = quietly((hook) => browserRecorder()?.onLeave(hook));
/** A tracker for one mounted player. */
export const lectureTracker = () => createLectureTracker({
    now: () => Date.now(),
    record: quietly((...event) => browserRecorder()?.record(...event)),
});
