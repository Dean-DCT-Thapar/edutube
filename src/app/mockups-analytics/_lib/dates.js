// Dates as the API sends them ("YYYY-MM-DD", India time) and how the page writes them.
// Written out by hand so the server and every browser print the same text.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const WEEKDAYS_SHORT = WEEKDAYS.map((d) => d.slice(0, 3));

const DAY_MS = 86_400_000;
const IST_MS = 5.5 * 3_600_000;
const utc = (date) => new Date(`${date}T00:00:00Z`);

export const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && !Number.isNaN(utc(value).getTime());
export const addDays = (date, n) => new Date(utc(date).getTime() + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from, to) => Math.round((utc(to) - utc(from)) / DAY_MS) + 1; // Both included.
/** 0 is Monday. */
export const weekdayOf = (date) => (utc(date).getUTCDay() + 6) % 7;
export const mondayOf = (date) => addDays(date, -weekdayOf(date));

export function eachDay(from, to) {
    const n = Math.max(0, daysBetween(from, to));
    return Array.from({ length: n }, (_, i) => addDays(from, i));
}

const NBSP = '\u00a0'; // Keeps "16 Dec" on one line.
/** "16 Dec", or "16 Dec 2026". */
export function shortDate(date, withYear = false) {
    const d = utc(date);
    return `${d.getUTCDate()}${NBSP}${MONTHS[d.getUTCMonth()]}${withYear ? `${NBSP}${d.getUTCFullYear()}` : ''}`;
}
/** "Wed 16 Dec" */
export const dayName = (date) => `${WEEKDAYS_SHORT[weekdayOf(date)]} ${shortDate(date)}`;

/** "17 Nov – 16 Dec 2026", "21 – 27 Sep 2026", "16 Dec 2026". */
export function spanText(from, to, withYear = true) {
    if (from === to) return shortDate(from, withYear);
    const sameMonth = from.slice(0, 7) === to.slice(0, 7);
    const sameYear = from.slice(0, 4) === to.slice(0, 4);
    const start = sameMonth ? String(utc(from).getUTCDate()) : shortDate(from, withYear && !sameYear);
    return `${start}${NBSP}– ${shortDate(to, withYear)}`;
}

const inIndia = (iso) => new Date(new Date(iso).getTime() + IST_MS).toISOString();
export const istDate = (iso) => inIndia(iso).slice(0, 10);
/** "2:20 pm" */
export function clock(iso) {
    const [h, m] = inIndia(iso).slice(11, 16).split(':');
    return `${Number(h) % 12 || 12}:${m}${NBSP}${Number(h) < 12 ? 'am' : 'pm'}`;
}
/** "Today, 2:20 pm" or "9 Dec, 2:20 pm". */
export function moment(iso, today) {
    const date = istDate(iso);
    return `${date === today ? 'Today' : shortDate(date)}, ${clock(iso)}`;
}

/** 9 -> "9 am" */
export const hourName = (h) => `${h % 12 || 12}${NBSP}${h % 24 < 12 ? 'am' : 'pm'}`;
/** 21 -> "9 – 10 pm" */
export function hourSpan(h) {
    const end = (h + 1) % 24;
    return (h < 12) === (end < 12) ? `${h % 12 || 12}${NBSP}–${NBSP}${hourName(end)}` : `${hourName(h)} – ${hourName(end)}`;
}
