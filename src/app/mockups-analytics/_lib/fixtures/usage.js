// Made-up numbers in exactly the shapes of edutube-backend's docs/analytics-api.md.
// Every number comes from one pretend campus, day by day, so the views agree with each other
// for any range. Nothing here is real.
import { addDays, daysBetween, eachDay, mondayOf, weekdayOf } from '../dates';

export const TODAY = '2026-12-16';
export const NOW = '2026-12-16T08:50:00.000Z';
const ROLLED_UP = '2026-12-16T08:45:00.000Z';
const PEOPLE_FROM = '2025-11-12';
export const RECORDING_FROM = '2026-11-23';

export const PERIODS = {
    periods: [
        { id: 1, kind: 'semester', label: 'Odd semester 2026', starts_on: '2026-07-20', ends_on: '2026-12-18' },
        { id: 2, kind: 'exam_week', label: 'Mid-sems', starts_on: '2026-09-21', ends_on: '2026-09-27' },
        { id: 3, kind: 'exam_week', label: 'End-sems', starts_on: '2026-12-07', ends_on: '2026-12-18' },
    ],
    current_semester: { id: 1, kind: 'semester', label: 'Odd semester 2026', starts_on: '2026-07-20', ends_on: '2026-12-18' },
};
export const SETTINGS = {
    teachers_can_view: true,
    updated_at: '2026-12-02T05:40:00.000Z',
    updated_by: { id: 1, name: 'Admin A' },
};

// ---------- The pretend campus ----------

/** The same "random" number (0 to 1) for the same words, every time. */
export function rand(...words) {
    let h = 2166136261;
    for (const c of words.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const between = (lo, hi, ...words) => lo + (hi - lo) * rand(...words);
const sum = (list) => list.reduce((a, b) => a + b, 0);

export const isExam = (date) => PERIODS.periods.some((p) => p.kind === 'exam_week' && date >= p.starts_on && date <= p.ends_on);
const isBreak = (date) => (date >= '2026-05-25' && date < '2026-07-20') || date < '2026-01-12';
const estimated = (date) => date < RECORDING_FROM;

function activeOn(date) {
    if (date > TODAY || date < PEOPLE_FROM) return 0;
    let n = [104, 110, 117, 112, 90, 58, 74][weekdayOf(date)] * between(0.9, 1.1, 'active', date);
    if (isBreak(date)) n *= 0.18;
    else if (date < '2026-07-20') n *= 0.72;
    if (isExam(date)) n *= weekdayOf(date) > 4 ? 2.5 : 1.75;
    else if (isExam(addDays(date, 7))) n *= 1.3;
    if (date === TODAY) n *= 0.62; // The day isn't over.
    return Math.round(n);
}
const early = (date) => date >= '2026-07-20' && date < '2026-08-10';
const newOn = (date) => Math.min(activeOn(date), Math.round(between(0, isBreak(date) ? 1 : early(date) ? 13 : 4, 'new', date)));
const signUpsOn = (date) => (date > TODAY ? 0 : Math.round(between(0, early(date) ? 11 : 2.4, 'sign', date)));
const watchedOn = (date) => activeOn(date) * between(1500, 2500, 'watch', date);

/** Different students over some days: fewer than the days added up, because people come back. */
function differentStudents(days, share = 1) {
    if (!days.length) return 0;
    const active = days.map((d) => activeOn(d) * share);
    const everyone = 960 * share;
    const spread = everyone * (1 - Math.exp(-sum(active) / (everyone * days.length ** 0.42)));
    return Math.max(Math.round(Math.max(...active)), Math.round(spread), sum(days.map(newOn)) * share);
}

const WEEKDAY_HOURS = [5, 2, 1, 0, 0, 0, 1, 2, 6, 11, 14, 13, 9, 8, 12, 13, 12, 10, 9, 13, 20, 25, 23, 13];
const WEEKEND_HOURS = [7, 3, 1, 0, 0, 0, 0, 1, 3, 7, 12, 15, 14, 11, 12, 15, 16, 14, 11, 12, 17, 21, 20, 13];
const EXAM_HOURS = [20, 14, 8, 4, 2, 3, 7, 13, 14, 10, 13, 16, 15, 14, 17, 19, 19, 17, 15, 19, 26, 31, 32, 27];
const NOW_HOUR = 14;
function atHour(date, hour, share = 1) {
    if (date === TODAY && hour > NOW_HOUR) return 0;
    const mix = isExam(date) ? EXAM_HOURS : weekdayOf(date) > 4 ? WEEKEND_HOURS : WEEKDAY_HOURS;
    return Math.round(((activeOn(date) * share * mix[hour]) / 100) * between(0.8, 1.2, 'hour', date, hour));
}

// ---------- What every view starts with ----------

const past = (date) => (date > TODAY ? TODAY : date);
const estimatedPart = (from, to) => (estimated(from) ? { from, to: to < RECORDING_FROM ? to : addDays(RECORDING_FROM, -1) } : null);

export function makeRange(from, to, period = null) {
    const end = past(to);
    const days = daysBetween(from, end);
    const before = { from: addDays(from, -days), to: addDays(from, -1) };
    return {
        range: { from, to: end, days, period, estimated: estimatedPart(from, end) },
        previous_range: { ...before, estimated: estimatedPart(before.from, before.to) },
        recording_started_on: RECORDING_FROM,
        people_from: PEOPLE_FROM,
        visits_from: RECORDING_FROM,
        rolled_up_at: ROLLED_UP,
        generated_at: NOW,
    };
}

const peopleKnown = (from) => from >= PEOPLE_FROM;
const visitsKnown = (from) => from >= RECORDING_FROM;
const known = (from, isKnown, value) => (isKnown(from) ? value : null);

function pair(meta, value, isKnown = peopleKnown) {
    const { range, previous_range: prev } = meta;
    return {
        value: value(eachDay(range.from, range.to)),
        previous: known(prev.from, isKnown, value(eachDay(prev.from, prev.to))),
    };
}

function heatmapOf(days, weeks, hourly) {
    const kept = days.filter((d) => weeks === 'all' || isExam(d) === (weeks === 'exam'));
    const cells = [];
    for (let weekday = 0; weekday < 7; weekday += 1) {
        const those = kept.filter((d) => weekdayOf(d) === weekday);
        for (let hour = 0; hour < 24; hour += 1) {
            const total = sum(those.map((d) => hourly(d, hour)));
            cells.push({ weekday, hour, total, average: those.length ? Math.round((total / those.length) * 10) / 10 : 0 });
        }
    }
    return { weeks, days: kept.length, cells };
}

function nowPairs(count, semester = PERIODS.current_semester) {
    const monday = mondayOf(TODAY);
    const weekSoFar = eachDay(monday, TODAY);
    const term = eachDay(semester.starts_on, TODAY);
    const beforeTerm = eachDay(addDays(semester.starts_on, -term.length), addDays(semester.starts_on, -1));
    return {
        today: { value: count([TODAY]), previous: count([addDays(TODAY, -1)]) },
        week: { value: count(weekSoFar), previous: count(weekSoFar.map((d) => addDays(d, -7))) },
        semester: { value: count(term), previous: count(beforeTerm) },
    };
}

const recorded = (days) => days.filter((d) => !estimated(d));
const watchedIn = (days) => (recorded(days).length ? Math.round(sum(recorded(days).map(watchedOn))) : null);
const visitLength = (days) => (recorded(days).length ? Math.round(between(1000, 1300, 'visit', days[0], days.length)) : null);
const mostAtOnce = (days, share = 1) => (recorded(days).length ? Math.max(...recorded(days).map((d) => Math.round(activeOn(d) * share * 0.31))) : null);

// ---------- Views ----------

export function overview(from, to, { weeks = 'all', period = null } = {}) {
    const meta = makeRange(from, to, period);
    const days = eachDay(meta.range.from, meta.range.to);
    const news = (list) => sum(list.map(newOn));
    return {
        ...meta,
        kpis: {
            active_students: { range: pair(meta, differentStudents), ...nowPairs(differentStudents) },
            new_students: pair(meta, news),
            returning_students: pair(meta, (list) => differentStudents(list) - news(list)),
            new_sign_ups: pair(meta, (list) => sum(list.map(signUpsOn)), () => true),
            watch_seconds: pair(meta, watchedIn, visitsKnown),
            avg_visit_seconds: pair(meta, visitLength, visitsKnown),
            peak_sessions: pair(meta, mostAtOnce, visitsKnown),
        },
        heatmap: heatmapOf(days, weeks, atHour),
        daily: days.map((date) => ({ date, active_students: activeOn(date), exam_week: isExam(date), estimated: estimated(date) })),
    };
}

function weeksOf(days) {
    const byMonday = new Map();
    for (const d of days) byMonday.set(mondayOf(d), [...(byMonday.get(mondayOf(d)) ?? []), d]);
    return [...byMonday];
}

export function students(from, to, { period = null } = {}) {
    const meta = makeRange(from, to, period);
    const days = eachDay(meta.range.from, meta.range.to);
    const numbers = (list) => {
        const active = differentStudents(list);
        const fresh = sum(list.map(newOn));
        return { sign_ups: sum(list.map(signUpsOn)), active_students: active, new_students: fresh, returning_students: active - fresh };
    };
    const totals = numbers(days);
    const seen = recorded(days);
    const visits = sum(seen.map(activeOn));
    const entry = (name, share, guests, pages) => ({
        entry: name,
        sessions: seen.length ? Math.round(visits * share) : null,
        guest_sessions: seen.length ? Math.round(visits * guests) : null,
        page_views: seen.length ? Math.round(visits * share * pages) : null,
        guest_page_views: seen.length ? Math.round(visits * guests * 2.1) : null,
    });
    return {
        ...meta,
        totals,
        daily: days.map((date) => ({ date, exam_week: isExam(date), estimated: estimated(date), ...numbers([date]) })),
        weekly: weeksOf(days).map(([week, list]) => ({ week, days: list.length, ...numbers(list) })),
        devices: {
            phone: Math.round(totals.active_students * (seen.length ? 0.61 : 0)),
            tablet: Math.round(totals.active_students * (seen.length ? 0.03 : 0)),
            desktop: Math.round(totals.active_students * (seen.length ? 0.47 : 0)),
            unknown: Math.round(totals.active_students * (seen.length === days.length ? 0 : seen.length ? 0.09 : 1)),
        },
        entries: [entry('shared_link', 0.24, 0.13, 4.2), entry('direct', 0.83, 0.05, 7.4), entry('internal', 0.11, 0.01, 3.1), entry('unknown', 0.02, 0.01, 1.6)],
        breakdown: null,
    };
}

// ---------- Before anything is recorded ----------

const nothing = { value: null, previous: null };
function emptyMeta() {
    const { range, previous_range } = makeRange(addDays(TODAY, -29), TODAY);
    return { range: { ...range, estimated: null }, previous_range: { ...previous_range, estimated: null }, recording_started_on: TODAY, people_from: null, visits_from: TODAY };
}
const emptyKpis = {
    active_students: { range: nothing, today: nothing, week: nothing, semester: nothing },
    new_students: nothing,
    returning_students: nothing,
    watch_seconds: nothing,
    avg_visit_seconds: nothing,
    peak_sessions: nothing,
};
const noDays = (meta) => eachDay(meta.range.from, meta.range.to).map((date) => ({ date, active_students: null, exam_week: isExam(date), estimated: false }));

export function emptyOverview() {
    const meta = emptyMeta();
    return { ...meta, kpis: { ...emptyKpis, new_sign_ups: nothing }, heatmap: { weeks: 'all', days: 0, cells: [] }, daily: noDays(meta) };
}
export function emptyStudents() {
    const none = { sign_ups: null, active_students: null, new_students: null, returning_students: null };
    return { ...emptyMeta(), totals: none, daily: [], weekly: [], devices: null, entries: [], breakdown: null };
}
export function emptyContent() {
    return {
        ...emptyMeta(),
        viewers_exact: true,
        top_courses: { by_viewers: [], by_watch_time: [] },
        top_lectures: { by_viewers: [], by_watch_time: [] },
        courses_without_views: { total: 0, items: [] },
        embed_errors: null,
        failed_searches: [],
    };
}

// ---------- One course, for its teacher ----------

const COURSE_SHARE = 0.26;
/** Nothing describes 1 to 4 students. */
export const few = (n) => (n > 0 && n < 5 ? null : n);
const hideFew = (map) => ({ ...map, cells: map.cells.map((c) => (few(c.total) === null ? { ...c, total: null, average: null } : c)) });
const inCourse = (days) => {
    const seen = recorded(days);
    return seen.length ? Math.round(differentStudents(seen, COURSE_SHARE)) : null;
};

export function insights(from, to, { weeks = 'all', period = null } = {}) {
    const meta = { ...makeRange(from, to, period), people_from: RECORDING_FROM };
    const days = eachDay(meta.range.from, meta.range.to);
    const seen = recorded(days);
    const coursePair = (value) => {
        const p = pair(meta, value, visitsKnown);
        return { value: p.value === null ? null : few(p.value), previous: p.previous === null ? null : few(p.previous) };
    };
    const newHere = (list) => (recorded(list).length ? Math.round(inCourse(list) * 0.22) : null);
    const now = nowPairs(inCourse);
    const hide = ({ value, previous }) => ({ value: few(value), previous: previous === null ? null : few(previous) });
    return {
        ...meta,
        course: { id: 12, name: 'Data Structures', course_code: 'CS201', instance_name: 'Batch A' },
        kpis: {
            active_students: { range: coursePair(inCourse), today: hide(now.today), week: hide(now.week), semester: { value: few(now.semester.value), previous: null } },
            new_students: coursePair(newHere),
            returning_students: coursePair((list) => (recorded(list).length ? inCourse(list) - newHere(list) : null)),
            new_enrolments: { value: null, previous: null }, // 3 students: too few to say.
            watch_seconds: pair(meta, (list) => (watchedIn(list) === null ? null : Math.round(watchedIn(list) * 0.093)), visitsKnown),
            avg_visit_seconds: pair(meta, visitLength, visitsKnown),
            peak_sessions: coursePair((list) => mostAtOnce(list, COURSE_SHARE)),
        },
        heatmap: hideFew(heatmapOf(seen, weeks, (d, h) => atHour(d, h, COURSE_SHARE * 1.6))),
        daily: days.map((date) => ({ date, active_students: estimated(date) ? null : few(inCourse([date])), exam_week: isExam(date), estimated: false })),
        weekly: weeksOf(seen).map(([week, list]) => ({ week, days: list.length, active_students: few(inCourse(list)) })),
    };
}
export function emptyInsights() {
    const meta = emptyMeta();
    return {
        ...meta,
        course: { id: 12, name: 'Data Structures', course_code: 'CS201', instance_name: 'Batch A' },
        kpis: { ...emptyKpis, new_enrolments: nothing },
        heatmap: { weeks: 'all', days: 0, cells: [] },
        daily: noDays(meta),
        weekly: [],
        top_lectures: { by_viewers: [], by_watch_time: [], other: null },
    };
}

/** How busy the range is next to the last 30 days, and how much of it was recorded. */
export function rangeScale(from, to) {
    const days = eachDay(from, past(to));
    const usual = differentStudents(eachDay(addDays(TODAY, -29), TODAY));
    return { people: differentStudents(days) / usual, recorded: recorded(days).length / days.length };
}
