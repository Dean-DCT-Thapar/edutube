// Fictional data in the shape of GET /api/admin/analytics/basic, for tests and for looking at the
// page without the backend endpoint. Deterministic: the same period and end date give the same data.
// No real people, courses or numbers.

const COURSES = [
    ['Data Structures', 'Dr. Asha Verma'],
    ['Operating Systems', 'Dr. Rohan Mehta'],
    ['Computer Networks', 'Prof. Kavita Rao'],
    ['Database Systems', 'Dr. Asha Verma'],
    ['Discrete Mathematics', 'Prof. Vikram Sethi'],
    ['Engineering Physics', 'Dr. Neha Kapoor'],
    ['Signals and Systems', 'Prof. Arjun Malhotra'],
    ['Probability and Statistics', 'Dr. Priya Nair'],
    ['Theory of Computation', 'Prof. Vikram Sethi'],
    ['Software Engineering', 'Dr. Rohan Mehta'],
];

const LECTURES = [
    ['Binary search trees: insertion and deletion', 0],
    ['Process scheduling: round robin', 1],
    ['TCP congestion control', 2],
    ['Normal forms: 1NF to BCNF', 3],
    ['Graph traversal: BFS and DFS', 0],
    ['Paging and virtual memory', 1],
    ['Relations and their properties', 4],
    ['Bayes theorem with examples', 7],
    ['Fourier series, part 1', 6],
    ['Deadlocks and the banker\'s algorithm', 1],
];

function rng(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 2 ** 32;
    };
}

// How busy each hour is on a weekday (India time): a morning peak, a lull, an evening peak.
const HOUR_SHAPE = [
    0.15, 0.08, 0.04, 0.02, 0.02, 0.04, 0.12, 0.3, 0.55, 0.75, 0.85, 0.8,
    0.6, 0.55, 0.6, 0.65, 0.6, 0.7, 0.85, 1, 0.95, 0.8, 0.55, 0.3,
];
const DAY_SHAPE = [1, 0.95, 1, 0.9, 0.8, 0.5, 0.6]; // Mon..Sun

/** A response for `period`, ending on `end` (default 14 Dec 2026, so shots don't drift). */
export function analyticsFixture(period = '30d', { end = '2026-12-14' } = {}) {
    const days = { '7d': 7, '30d': 30, '90d': 90 }[period] ?? 30;
    const random = rng(days * 7919);
    const endMs = Date.parse(`${end}T00:00:00Z`);

    const daily = [];
    for (let i = days - 1; i >= 0; i--) {
        const date = new Date(endMs - i * 86400000).toISOString().slice(0, 10);
        const weekday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
        const base = 40 * DAY_SHAPE[weekday] * (0.8 + random() * 0.4);
        const active = Math.round(base);
        daily.push({
            date,
            active_students: active,
            sign_ins: Math.round(active * (1.2 + random() * 0.3)),
            watches: Math.round(active * (2.4 + random() * 0.8)),
        });
    }

    const heatmap = [];
    let busiest = { weekday: 0, hour: 0 };
    let top = -1;
    const scale = days / 30;
    for (let weekday = 0; weekday < 7; weekday++) {
        for (let hour = 0; hour < 24; hour++) {
            const count = Math.round(14 * scale * DAY_SHAPE[weekday] * HOUR_SHAPE[hour] * (0.75 + random() * 0.5));
            heatmap.push({ weekday, hour, count });
            if (count > top) { top = count; busiest = { weekday, hour }; }
        }
    }

    const sum = (key) => daily.reduce((n, d) => n + d[key], 0);
    const activeStudents = Math.min(240, Math.round(Math.max(...daily.map((d) => d.active_students)) * (1 + days / 25)));

    const top_courses = COURSES.map(([name, teacher], i) => {
        const watches = Math.round((sum('watches') / 4) * 0.82 ** i);
        return { id: 101 + i, name, teacher, active_students: Math.max(1, Math.round(activeStudents * 0.6 * 0.85 ** i)), watches };
    });
    const top_lectures = LECTURES.map(([title, course], i) => ({
        id: 501 + i,
        title,
        course: COURSES[course][0],
        watches: Math.round((sum('watches') / 12) * 0.86 ** i),
        avg_progress: Math.round(82 - i * 3.5 - random() * 6),
    }));

    return {
        period,
        from: new Date(endMs - (days - 1) * 86400000 - 5.5 * 3600000).toISOString(),
        to: new Date(endMs + 86400000 - 5.5 * 3600000 - 1000).toISOString(),
        generated_at: new Date(endMs + 10 * 3600000).toISOString(),
        totals: {
            students: 240,
            teachers: 18,
            courses: 32,
            lectures: 610,
            active_students: activeStudents,
            sign_ins: sum('sign_ins'),
            lectures_watched: sum('watches'),
        },
        daily,
        heatmap,
        busiest,
        top_courses,
        top_lectures,
        caveat: "Built from watch history and sign-ins; page visits aren't recorded yet.",
    };
}

/** A period with no activity at all (a new install): zeros everywhere, empty tables. */
export function emptyAnalyticsFixture(period = '7d') {
    const full = analyticsFixture(period);
    return {
        ...full,
        totals: { ...full.totals, active_students: 0, sign_ins: 0, lectures_watched: 0 },
        daily: full.daily.map((d) => ({ ...d, active_students: 0, sign_ins: 0, watches: 0 })),
        heatmap: full.heatmap.map((c) => ({ ...c, count: 0 })),
        busiest: null,
        top_courses: [],
        top_lectures: [],
    };
}
