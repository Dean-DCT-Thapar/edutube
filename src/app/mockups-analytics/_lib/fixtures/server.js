// Made-up server readings in the shapes of edutube-backend's docs/server-health.md. Nothing here is real.
import { NOW, rand } from './usage';

const at = (minutesAgo) => new Date(new Date(NOW).getTime() - minutesAgo * 60_000).toISOString();
const round = (v) => Math.round(v * 10) / 10;

export const HEALTH = {
    generated_at: at(0),
    replicas: [
        { instance: '3f9c1b2a7d10', up: true, version: 'v42', started_at: at(3 * 1440 + 130), uptime_s: 267_000, minute: at(1), last_seen_s: 20, cpu_pct: 34.2, rss_mb: 402.3, heap_mb: 196.1, mem_limit_mb: 1024, event_loop_p99_ms: 4.1, requests: 431, errors_5xx: 0, p95_ms: 84.2 },
        { instance: 'a81e07c4f2b9', up: true, version: 'v42', started_at: at(3 * 1440 + 129), uptime_s: 266_940, minute: at(1), last_seen_s: 20, cpu_pct: 88.7, rss_mb: 655.8, heap_mb: 402.4, mem_limit_mb: 1024, event_loop_p99_ms: 61.3, requests: 512, errors_5xx: 2, p95_ms: 412 },
        { instance: 'c25d90be6a34', up: true, version: 'v42', started_at: at(214), uptime_s: 12_840, minute: at(1), last_seen_s: 20, cpu_pct: 29.5, rss_mb: 231, heap_mb: 104.7, mem_limit_mb: 1024, event_loop_p99_ms: 2.8, requests: 398, errors_5xx: 0, p95_ms: 79.9 },
        { instance: '7be4413d08af', up: false, version: 'v42', started_at: at(3 * 1440 + 128), uptime_s: null, minute: at(217), last_seen_s: 12_960, cpu_pct: 96.4, rss_mb: 1011.2, heap_mb: 871, mem_limit_mb: 1024, event_loop_p99_ms: 804, requests: 122, errors_5xx: 19, p95_ms: 1460 },
    ],
    database: {
        size_mb: 318.6,
        connections: 34,
        max_connections: 100,
        slow_queries: [
            { model: 'WatchHistory', action: 'findMany', ms: 1840, minute: at(218) },
            { model: null, action: 'queryRaw', ms: 1120, minute: at(601) },
            { model: 'User', action: 'findMany', ms: 912, minute: at(186) },
        ],
    },
    redis: { state: 'ok', used_mb: 14.8 },
    errors: [
        { id: 61, at: at(3), instance: 'a81e07c4f2b9', route: 'GET /api/courses/:id', status: 500, message: 'TypeError: Cannot read properties of null at src/controllers/courseController.js:120:18', request_id: '0b6f2a52-6b0e-4a34-9a3c-0f6f6e0f5a11', count: 2 },
        { id: 60, at: at(216), instance: '7be4413d08af', route: null, status: null, message: 'RangeError: out of memory', request_id: null, count: 1 },
        { id: 59, at: at(217), instance: '7be4413d08af', route: 'POST /api/watch/progress', status: 503, message: 'PrismaClientKnownRequestError P2024: timed out waiting for a database connection', request_id: '5d1c77e0-92fb-4f0e-8a86-2f4a9b1f6c02', count: 19 },
        { id: 58, at: at(1610), instance: '3f9c1b2a7d10', route: 'GET /api/search', status: 500, message: 'PrismaClientKnownRequestError P2010: raw query failed', request_id: 'c3f0a9d4-1be2-4c55-b7a1-6de5f8a90b73', count: 1 },
    ],
};

export const EMPTY_HEALTH = {
    generated_at: at(0),
    replicas: [],
    database: { size_mb: 318.6, connections: 12, max_connections: 100, slow_queries: [] },
    redis: { state: 'degraded', used_mb: null },
    errors: [],
};

const RANGES = { '1h': [1, 60], '24h': [5, 288], '7d': [30, 336], '14d': [60, 336] };
const DAY_SHAPE = [6, 3, 2, 1, 1, 1, 2, 4, 8, 12, 14, 13, 10, 9, 13, 14, 13, 11, 10, 14, 21, 25, 23, 14];

export function history(range = '24h') {
    const [step, count] = RANGES[range];
    const crash = 217;
    const points = Array.from({ length: count }, (_, i) => {
        const ago = (count - i) * step;
        const time = at(ago);
        // Nobody recorded anything for 75 minutes the night before (10 minutes in the last-hour view).
        const gap = range === '1h' ? ago > 32 && ago <= 42 : ago > 640 && ago <= Math.max(715, 640 + step);
        if (gap) {
            return { at: time, minutes: 0, replicas: null, cpu_pct: null, cpu_pct_max: null, rss_mb: null, heap_mb: null, mem_limit_mb: null, event_loop_p99_ms: null, requests_per_min: null, errors_5xx: null, p95_ms: null, db_conns: null, redis_ok: null, redis_used_mb: null };
        }
        const india = new Date(new Date(time).getTime() + 5.5 * 3_600_000);
        const hour = india.getUTCHours() + india.getUTCMinutes() / 60;
        const a = DAY_SHAPE[Math.floor(hour)];
        const load = a + (DAY_SHAPE[(Math.floor(hour) + 1) % 24] - a) * (hour % 1);
        const wobble = (name, lo, hi) => lo + (hi - lo) * rand(name, range, i);
        // One copy fills its memory over half an hour, then dies: `near` climbs from 0 to 1.
        const before = ago - crash;
        const near = before >= 0 && before < Math.max(35, step) ? Math.max(0.3, 1 - before / 35) : 0;
        const cpu = 5 + load * 2.1 * wobble('cpu', 0.9, 1.12) + near * 14;
        return {
            at: time,
            minutes: step,
            replicas: ago > crash ? 4 : 3,
            cpu_pct: round(cpu),
            cpu_pct_max: round(Math.min(101, cpu * wobble('max', 1.25, 1.6) + near * 45)),
            rss_mb: round(Math.max(near * 1011, 380 + load * 9 * wobble('rss', 0.95, 1.05))),
            heap_mb: round(Math.max(near * 871, 180 + load * 7)),
            mem_limit_mb: 1024,
            event_loop_p99_ms: round(near ** 4 * 800 + 2 + load * 0.5 * wobble('loop', 0.6, 1.8)),
            requests_per_min: Math.round(60 + load * 84 * wobble('req', 0.9, 1.1)),
            errors_5xx: near > 0.5 ? Math.round(near ** 3 * 19) : rand('5xx', range, i) > 0.985 ? 2 : 0,
            p95_ms: round(near ** 3 * 1300 + 62 + load * 6 * wobble('p95', 0.8, 1.4)),
            db_conns: Math.round(12 + load * 1.4),
            redis_ok: true,
            redis_used_mb: 14.8,
        };
    });
    return { range, from: points[0].at, to: at(0), step_minutes: step, points };
}
export function emptyHistory(range) {
    return { ...history(range), points: [] };
}
