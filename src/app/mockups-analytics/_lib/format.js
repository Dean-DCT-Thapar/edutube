// How numbers are written. null is "not known" in the API and always shows as a dash, never 0.

export const DASH = '–';
const known = (v) => typeof v === 'number' && Number.isFinite(v);

/** 12345 -> "12,345" */
export const num = (v) => (known(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : DASH);
export const one = (v) => (known(v) ? (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '') : DASH);

/** Watched time: hours, or minutes when it is less than one. */
export function hours(seconds) {
    if (!known(seconds)) return DASH;
    if (seconds > 0 && seconds < 3600) return `${Math.max(1, Math.round(seconds / 60))} min`;
    const h = seconds / 3600;
    return `${h < 10 ? one(h) : num(h)} h`;
}
export const minutes = (seconds) => (known(seconds) ? `${num(seconds / 60)} min` : DASH);

export function uptime(seconds) {
    if (!known(seconds)) return DASH;
    const d = Math.floor(seconds / 86_400);
    const h = Math.floor((seconds % 86_400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (d) return `${d} d ${h} h`;
    return h ? `${h} h ${m} min` : `${m} min`;
}

export const mb = (v) => (known(v) ? `${v < 10 ? one(v) : num(v)} MB` : DASH);
export const plural = (n, word, many = `${word}s`) => `${num(n)} ${n === 1 ? word : many}`;

/** The change from `previous`, or null when there is nothing fair to compare with. */
export function change({ value, previous } = {}) {
    if (!known(value) || !known(previous)) return null;
    if (previous === 0) return value === 0 ? { way: 'same', text: 'same' } : null;
    const pct = Math.round(((value - previous) / previous) * 100);
    if (pct === 0) return { way: 'same', text: 'same' };
    return { way: pct > 0 ? 'up' : 'down', text: `${Math.abs(pct)}%` };
}

/** Round axis steps from 0 to at least `max`: at most `count` of them. */
export function axisTicks(max, count = 4) {
    if (!known(max) || max <= 0) return [0, 1];
    const raw = Math.max(1, max / count); // Everything here is counted in whole numbers.
    const size = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * size).find((s) => s >= raw && Number.isInteger(s)) ?? 10 * size;
    const ticks = [];
    for (let i = 0; ; i += 1) {
        ticks.push(Math.round(i * step * 1000) / 1000);
        if (i * step >= max) return ticks;
    }
}
