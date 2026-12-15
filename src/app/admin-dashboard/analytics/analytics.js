// Pure helpers for the admin Analytics page: periods, labels, the daily chart's geometry and
// the weekday x hour heatmap. The page only lays these out. Tested in test/adminAnalytics.test.mjs.
// Data: GET /api/admin/analytics/basic?period=7d|30d|90d (times in Asia/Kolkata).

export const PERIODS = [
    { id: '7d', label: '7 days' },
    { id: '30d', label: '30 days' },
    { id: '90d', label: '90 days' },
];

export const DEFAULT_PERIOD = '30d';

/** The period id to ask for: a known one, else the default. */
export function normalizePeriod(value) {
    return PERIODS.some((p) => p.id === value) ? value : DEFAULT_PERIOD;
}

/** Weekdays as the backend numbers them: 0 = Monday. */
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const WEEKDAYS_SHORT = WEEKDAYS.map((d) => d.slice(0, 3));

const TZ = 'Asia/Kolkata';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 0-23 as a clock hour: 0 -> "12 am", 13 -> "1 pm". */
export function formatHour(hour) {
    const h = Number(hour);
    if (!Number.isInteger(h) || h < 0 || h > 23) return '';
    const twelve = h % 12 === 0 ? 12 : h % 12;
    return `${twelve} ${h < 12 ? 'am' : 'pm'}`;
}

/** Short hour label for the heatmap axis: 0 -> "12a", 15 -> "3p". */
export function shortHour(hour) {
    const label = formatHour(hour);
    return label ? label.replace(' am', 'a').replace(' pm', 'p') : '';
}

/** "2026-12-03" -> "3 Dec" (the date as written; no time zone shift). */
export function formatDay(isoDate) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate ?? ''));
    if (!m) return '';
    return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? ''}`.trim();
}

/** An ISO timestamp as a date in India time: "14 Dec 2026". */
export function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: 'numeric', month: 'numeric', year: 'numeric' })
            .formatToParts(d).map((p) => [p.type, p.value]),
    );
    // Month names from our own list: some ICU versions write "Sept".
    return `${Number(parts.day)} ${MONTHS[Number(parts.month) - 1]} ${parts.year}`;
}

/** The period's range for the page header: "15 Nov – 14 Dec 2026". */
export function formatRange(fromIso, toIso) {
    const from = formatDate(fromIso);
    const to = formatDate(toIso);
    if (!from || !to) return '';
    const [fd, fm, fy] = from.split(' ');
    const [, , ty] = to.split(' ');
    return fy === ty ? `${fd} ${fm} – ${to}` : `${from} – ${to}`;
}

/** 12345 -> "12,345"; anything that isn't a number -> "0". */
export function formatCount(n) {
    const value = Number(n);
    return Number.isFinite(value) ? Math.round(value).toLocaleString('en-IN') : '0';
}

/** What share of `part` is of `whole`, as "42%", or "" when it can't be said. */
export function percentOf(part, whole) {
    const p = Number(part);
    const w = Number(whole);
    if (!Number.isFinite(p) || !Number.isFinite(w) || w <= 0) return '';
    return `${Math.round((p / w) * 100)}%`;
}

/** True when the period has no activity at all (nothing to chart). */
export function hasActivity(data) {
    const t = data?.totals;
    if (!t) return false;
    return [t.active_students, t.sign_ins, t.lectures_watched].some((n) => Number(n) > 0);
}

/**
 * A round axis top at or above `n` whose quarters are whole, round numbers (the chart has a
 * gridline at each quarter): 0 -> 4, 43 -> 60, 118 -> 120.
 */
export function niceMax(n) {
    const quarter = Math.max(Number(n) || 0, 4) / 4;
    const pow = 10 ** Math.floor(Math.log10(quarter));
    for (const step of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
        const q = step * pow;
        if (q >= quarter && Number.isInteger(q)) return q * 4;
    }
    return 40 * pow;
}

/**
 * Geometry of the daily line chart, in px, for an SVG of `width` x `height`.
 * `series` is [{ key, ... }] naming fields of each day. Returns the plot box, the y ticks,
 * one path per series, the x positions of the days and which days get an axis label.
 */
export function chartGeometry(daily, series, { width, height, padLeft = 36, padRight = 8, padTop = 8, padBottom = 24 } = {}) {
    const days = Array.isArray(daily) ? daily : [];
    const w = Math.max(Number(width) || 0, padLeft + padRight + 1);
    const h = Math.max(Number(height) || 0, padTop + padBottom + 1);
    const plot = { left: padLeft, top: padTop, right: w - padRight, bottom: h - padBottom };
    const plotW = plot.right - plot.left;
    const plotH = plot.bottom - plot.top;

    const peak = days.reduce((m, d) => Math.max(m, ...series.map((s) => Number(d?.[s.key]) || 0)), 0);
    const yMax = niceMax(peak);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({ value: Math.round(yMax * f), y: plot.bottom - plotH * f }));

    const x = (i) => (days.length <= 1 ? plot.left + plotW / 2 : plot.left + (plotW * i) / (days.length - 1));
    const y = (v) => plot.bottom - (plotH * (Number(v) || 0)) / yMax;
    const xs = days.map((_, i) => x(i));

    const paths = series.map((s) => ({
        key: s.key,
        d: days.map((d, i) => `${i === 0 ? 'M' : 'L'}${round(x(i))},${round(y(d?.[s.key]))}`).join(''),
        points: days.map((d, i) => ({ x: x(i), y: y(d?.[s.key]) })),
    }));

    // About one label per 70px, always including the last day.
    const every = Math.max(1, Math.ceil(days.length / Math.max(1, Math.floor(plotW / 70))));
    const labels = [];
    for (let i = days.length - 1; i >= 0; i -= every) labels.unshift({ index: i, x: xs[i], text: formatDay(days[i]?.date) });

    return { plot, yMax, ticks, paths, xs, labels };
}

function round(n) {
    return Math.round(n * 10) / 10;
}

/** The day nearest to `px` (an x inside the SVG), or -1 when there are no days. */
export function nearestIndex(xs, px) {
    if (!Array.isArray(xs) || !xs.length) return -1;
    let best = 0;
    for (let i = 1; i < xs.length; i++) {
        if (Math.abs(xs[i] - px) < Math.abs(xs[best] - px)) best = i;
    }
    return best;
}

/** The heatmap's 168 cells as rows[weekday][hour] = count (missing cells are 0), and the top count. */
export function heatmapGrid(cells) {
    const rows = WEEKDAYS.map(() => Array(24).fill(0));
    let max = 0;
    for (const cell of Array.isArray(cells) ? cells : []) {
        const wd = Number(cell?.weekday);
        const hr = Number(cell?.hour);
        const count = Number(cell?.count) || 0;
        if (!Number.isInteger(wd) || wd < 0 || wd > 6 || !Number.isInteger(hr) || hr < 0 || hr > 23) continue;
        rows[wd][hr] += count;
        max = Math.max(max, rows[wd][hr]);
    }
    return { rows, max };
}

/** Shade 0-4 for a heatmap cell: 0 only when there was no activity at all. */
export function heatLevel(count, max) {
    const c = Number(count) || 0;
    if (c <= 0 || !(max > 0)) return 0;
    return Math.min(4, Math.max(1, Math.ceil((c / max) * 4)));
}

/** "Wednesday, 7 pm – 8 pm" for the busiest hour, or "" when there is none. */
export function busiestLabel(busiest, max = 1) {
    if (!busiest || !(max > 0)) return '';
    const day = WEEKDAYS[Number(busiest.weekday)];
    const hour = Number(busiest.hour);
    if (!day || !formatHour(hour)) return '';
    return `${day}, ${formatHour(hour)} – ${formatHour((hour + 1) % 24)}`;
}
