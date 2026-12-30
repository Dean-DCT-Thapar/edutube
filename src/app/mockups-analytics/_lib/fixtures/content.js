// Made-up courses, lectures and students in the shapes of docs/analytics-api.md (content, student,
// lookups) and docs/server-health.md (admin search). Nothing here is real.
import { eachDay, istDate, weekdayOf } from '../dates';
import { RECORDING_FROM, TODAY, few, isExam, makeRange, rand, rangeScale } from './usage';

// [id, code, name, instance, teacher, viewers, plays, hours, enrolled] over the last 30 days
const COURSES = [
    [12, 'CS201', 'Data Structures', 'Batch A', 'Teacher A', 148, 802, 214, 180],
    [9, 'CS101', 'Introduction to Programming', null, 'Teacher B', 131, 655, 158, 240],
    [31, 'MA102', 'Linear Algebra and Differential Equations', null, 'Teacher C', 117, 544, 187, 210],
    [14, 'CS305', 'Computer Networks', 'Batch B', 'Teacher A', 96, 412, 121, 120],
    [22, 'EC110', 'Digital Systems', null, 'Teacher D', 88, 371, 96, 150],
    [40, 'PH101', 'Engineering Physics', 'Morning', 'Teacher E', 74, 236, 58, 260],
    [18, 'CS310', 'Operating Systems', null, 'Teacher F', 69, 344, 133, 90],
    [27, 'ME120', 'Thermodynamics', null, 'Teacher G', 52, 189, 47, 130],
    [35, 'MA201', 'Probability and Statistics', 'Batch C', 'Teacher C', 47, 201, 71, 110],
    [51, 'CS420', 'Machine Learning', null, 'Teacher H', 38, 166, 82, 60],
];
// [id, title, course id, viewers, plays, hours]
const LECTURES = [
    [340, 'Trees and traversals', 12, 92, 171, 46],
    [212, 'Loops and nested loops', 9, 85, 149, 31],
    [344, 'Balanced trees: AVL rotations', 12, 81, 166, 52],
    [618, 'Eigenvalues and eigenvectors, with worked problems from last year', 31, 78, 139, 49],
    [347, 'Shortest paths', 12, 70, 128, 38],
    [405, 'TCP: congestion control', 14, 63, 98, 27],
    [219, 'Pointers, slowly', 9, 61, 134, 35],
    [502, 'Flip-flops and latches', 22, 57, 83, 19],
    [455, 'Paging and page tables', 18, 49, 91, 33],
    [621, 'Second-order equations', 31, 44, 76, 25],
];
// More lectures of course 12, for its teacher's page.
const COURSE_LECTURES = [
    ...LECTURES.filter((l) => l[2] === 12),
    [338, 'Stacks and queues', 12, 41, 63, 15],
    [339, 'Linked lists', 12, 36, 55, 12],
    [349, 'Hashing', 12, 29, 44, 11],
    [351, 'Heaps and priority queues', 12, 24, 37, 9],
];
const courseById = new Map(COURSES.map((c) => [c[0], c]));

const byWatchTime = (list) => [...list].sort((a, b) => (b.watch_seconds ?? 0) - (a.watch_seconds ?? 0));
const byViewers = (list) => [...list].sort((a, b) => b.viewers - a.viewers);

const scaled = (n, by) => Math.max(1, Math.round(n * by));
const courseRow = ([id, course_code, name, instance_name, teacher, viewers, plays, h], s) => ({
    id, name, course_code, instance_name, teacher,
    viewers: scaled(viewers, s.people), plays: scaled(plays, s.people),
    watch_seconds: s.recorded ? Math.round(h * 3600 * s.people * s.recorded) : null,
});
const lectureRow = ([id, title, course_id, viewers, plays, h], s) => ({
    id, title, course_id, course: courseById.get(course_id)[2],
    viewers: scaled(viewers, s.people), plays: scaled(plays, s.people),
    watch_seconds: s.recorded ? Math.round(h * 3600 * s.people * s.recorded) : null,
});

const exact = (range) => !(range.from < RECORDING_FROM && range.to < TODAY);

export function content(from, to, { period = null } = {}) {
    const meta = makeRange(from, to, period);
    const s = rangeScale(from, to);
    const courses = COURSES.map((c) => courseRow(c, s));
    const lectures = LECTURES.map((l) => lectureRow(l, s));
    const idle = [
        [61, 'Engineering Drawing', 'ME101', null, 'Teacher G', 212],
        [63, 'Technical Communication', 'HU103', 'Batch A', 'Teacher J', 164],
        [58, 'Environmental Studies', 'HU110', null, 'Teacher K', 131],
        [66, 'Materials Science', 'ME210', null, 'Teacher E', 74],
        [70, 'Signals and Systems', 'EC201', 'Evening', 'Teacher D', 58],
    ];
    return {
        ...meta,
        viewers_exact: exact(meta.range),
        top_courses: { by_viewers: byViewers(courses), by_watch_time: byWatchTime(courses) },
        top_lectures: { by_viewers: byViewers(lectures), by_watch_time: byWatchTime(lectures) },
        courses_without_views: {
            total: idle.length,
            items: idle.map(([id, name, course_code, instance_name, teacher, enrolled]) => ({ id, name, course_code, instance_name, teacher, enrolled })),
        },
        embed_errors: s.recorded
            ? [
                { id: 507, title: 'Karnaugh maps', course_id: 22, course: 'Digital Systems', errors: 23, sessions: 17, last_at: '2026-12-16T07:12:00.000Z' },
                { id: 233, title: 'Recursion, part 2', course_id: 9, course: 'Introduction to Programming', errors: 9, sessions: 8, last_at: '2026-12-15T16:40:00.000Z' },
                { id: 640, title: 'Lab: Newton’s rings', course_id: 40, course: 'Engineering Physics', errors: 4, sessions: 4, last_at: '2026-12-11T10:05:00.000Z' },
            ]
            : null,
        failed_searches: s.recorded
            ? [['laplace transform', 14, 14], ['compiler design', 11, 11], ['previous year papers', 9, 9], ['dbms', 7, 12], ['matlab', 5, 5], ['fluid mechanics', 4, 6]]
                .map(([term, zero_result_searches, searches]) => ({ term, zero_result_searches, searches }))
            : [],
    };
}

/** Viewings that ended in each 5% of the video; they add up to the plays. */
function stopsOf(id, plays) {
    const bump = 4 + Math.floor(rand('bump', id) * 9);
    const weights = Array.from({ length: 20 }, (_, i) => {
        if (i === 0) return 14;
        if (i === 19) return 34;
        return 1.4 + 3 * rand('stop', id, i) + (i === bump ? 9 : 0) + (i < 3 ? 3 : 0);
    });
    const all = weights.reduce((a, b) => a + b, 0);
    const stops = weights.map((w) => Math.floor((w / all) * plays));
    stops[19] += plays - stops.reduce((a, b) => a + b, 0);
    return stops;
}

const findLecture = (id) => [...LECTURES, ...COURSE_LECTURES].find((l) => l[0] === Number(id));

/** ?lecture_id=… : only the drop-off. Null is the API's 404. */
export function lectureDropOff(id, from, to) {
    const found = findLecture(id);
    if (!found) return null;
    const row = lectureRow(found, rangeScale(from, to));
    return {
        viewers_exact: exact(makeRange(from, to).range),
        drop_off: { lecture: { id: row.id, title: row.title }, plays: row.plays, viewers: row.viewers, stops: stopsOf(row.id, row.plays) },
    };
}

/** The lectures of the teacher's course; those with 1 to 4 viewers are only counted together. */
export function courseTopLectures(from, to) {
    const s = rangeScale(from, to);
    const rows = s.recorded ? COURSE_LECTURES.map((l) => lectureRow(l, s)).filter((l) => few(l.viewers) !== null) : [];
    return {
        by_viewers: byViewers(rows),
        by_watch_time: byWatchTime(rows),
        other: s.recorded ? { lectures: 6, viewers: 11, plays: 17, watch_seconds: 9400 } : null,
    };
}

// ---------- People ----------

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const STUDENTS = LETTERS.map((letter, i) => ({
    id: 77 + i,
    name: `Student ${letter}`,
    email: `student.${letter.toLowerCase()}@example.edu`,
    roll_number: `10000000${i + 1}`,
}));

/** The search user management already has: by name or email. */
export function findStudents(q) {
    const text = q.trim().toLowerCase();
    if (text.length < 2) return [];
    return STUDENTS.filter((s) => s.name.toLowerCase().includes(text) || s.email.includes(text)).slice(0, 5);
}

// [lecture, progress, last watched] and [course, enrolled, lectures, opened, completed, last watched]
const LECTURES_SEEN = [
    [344, 62, '2026-12-15T17:52:00.000Z'],
    [340, 100, '2026-12-15T16:58:00.000Z'],
    [347, 18, '2026-12-14T18:31:00.000Z'],
    [618, 100, '2026-12-13T15:20:00.000Z'],
    [621, 94, '2026-12-12T16:02:00.000Z'],
    [351, 41, '2026-12-11T18:47:00.000Z'],
    [349, 100, '2026-12-10T17:15:00.000Z'],
    [338, 100, '2026-12-08T14:39:00.000Z'],
];
const COURSES_SEEN = [
    [12, true, 42, 31, 24, '2026-12-15T17:52:00.000Z'],
    [31, true, 36, 14, 9, '2026-12-13T15:20:00.000Z'],
    [9, true, 48, 48, 45, '2026-11-02T12:00:00.000Z'],
    [18, false, 40, 2, 0, '2026-10-19T09:31:00.000Z'],
];
// The hours those times fall in, so that the days agree with them.
const SEEN = new Map();
for (const time of [...LECTURES_SEEN, ...COURSES_SEEN].map((row) => row.at(-1))) {
    const hour = new Date(new Date(time).getTime() + 5.5 * 3_600_000).getUTCHours();
    SEEN.set(istDate(time), [...(SEEN.get(istDate(time)) ?? []), hour]);
}

/** One student. Null is the API's 404. */
export function student(id, from, to, { period = null } = {}) {
    const who = STUDENTS.find((s) => s.id === Number(id));
    if (!who) return null;
    const meta = makeRange(from, to, period);
    const days = eachDay(meta.range.from, meta.range.to)
        .filter((d) => d < TODAY && (SEEN.has(d) || rand('came', id, d) < (isExam(d) ? 0.86 : weekdayOf(d) > 4 ? 0.34 : 0.48)))
        .map((date) => {
            const guess = date < RECORDING_FROM;
            const start = rand('start', id, date) < 0.3 ? 10 + Math.floor(rand('am', id, date) * 5) : 19 + Math.floor(rand('pm', id, date) * 3);
            const length = 1 + Math.floor(rand('long', id, date) * (isExam(date) ? 4 : 2.4));
            const late = isExam(date) && rand('late', id, date) < 0.4 ? [0, 1] : [];
            const usual = Array.from({ length }, (_, i) => start + i).filter((h) => h < 24);
            const hours = [...new Set([...late, ...usual, ...(SEEN.get(date) ?? [])])].sort((a, b) => a - b);
            return {
                date,
                estimated: guess,
                page_views: guess ? null : 4 + Math.floor(rand('pages', id, date) * 18),
                plays: guess ? null : 1 + Math.floor(rand('plays', id, date) * 5),
                watch_seconds: guess ? null : Math.round(hours.length * (900 + 1500 * rand('sec', id, date))),
                hours,
            };
        });
    return {
        ...meta,
        student: { id: who.id, name: who.name, roll_number: who.roll_number, programme: null, branch: null, year: null, section: null, created_at: '2026-08-03T06:10:00.000Z' },
        last_seen: '2026-12-15T17:52:00.000Z',
        devices: meta.range.to < RECORDING_FROM ? [] : ['phone', 'desktop'],
        days,
        courses: COURSES_SEEN.map(([cid, enrolled, lectures, lectures_opened, lectures_completed, last_watched]) => {
            const c = courseById.get(cid);
            return { id: cid, name: c[2], course_code: c[1], instance_name: c[3], enrolled, lectures, lectures_opened, lectures_completed, last_watched };
        }),
        lectures: {
            total: 95,
            items: LECTURES_SEEN.map(([lid, progress, last_watched]) => {
                const l = findLecture(lid);
                return { id: lid, title: l[1], course_id: l[2], course: courseById.get(l[2])[2], progress, completed: progress >= 90, last_watched };
            }),
        },
    };
}

export const LOOKUPS = {
    lookups: [
        ['2026-12-16T08:31:00.000Z', 'Admin A', 2],
        ['2026-12-15T11:04:00.000Z', 'Admin B', 0],
        ['2026-12-15T10:58:00.000Z', 'Admin B', 4],
        ['2026-12-11T06:22:00.000Z', 'Admin A', 0],
        ['2026-12-09T09:45:00.000Z', 'Admin A', null],
    ].map(([at, admin, who], i) => ({
        id: 40 - i,
        at,
        admin: { id: admin === 'Admin A' ? 1 : 2, name: admin },
        student: who === null ? { id: 91, name: null, roll_number: null } : { id: STUDENTS[who].id, name: STUDENTS[who].name, roll_number: STUDENTS[who].roll_number },
    })),
};

// ---------- GET /api/admin/search ----------

const TEACHERS = [...new Set(COURSES.map((c) => c[4]))].map((name, i) => ({ id: 200 + i, name, email: `${name.toLowerCase().replace(' ', '.')}@example.edu`, role: 'teacher' }));
const USERS = [...TEACHERS, ...STUDENTS.map(({ id, name, email }) => ({ id, name, email, role: 'student' })), { id: 1, name: 'Admin A', email: 'admin.a@example.edu', role: 'admin' }];

export function adminSearch(q) {
    const text = q.trim().toLowerCase();
    const rank = (...fields) => {
        const all = fields.filter(Boolean).map((f) => f.toLowerCase());
        if (all.some((f) => f === text)) return 0;
        if (all.some((f) => f.startsWith(text))) return 1;
        return all.some((f) => f.includes(text)) ? 2 : 3;
    };
    const top = (list, fields, name) => list
        .map((item) => [rank(...fields(item)), item])
        .filter(([r]) => r < 3)
        .sort((a, b) => a[0] - b[0] || name(a[1]).localeCompare(name(b[1])))
        .slice(0, 5)
        .map(([, item]) => item);
    const instances = COURSES.map((c) => ({ id: c[0], instance_name: c[3], course_code: c[1], course_name: c[2], teacher_name: c[4], is_active: c[0] !== 27 }));
    const lectures = [...LECTURES, ...COURSE_LECTURES.slice(3)].map((l) => {
        const c = courseById.get(l[2]);
        return { id: l[0], title: l[1], course_instance_id: l[2], course_code: c[1], course_name: c[2] };
    });
    return {
        q: q.trim(),
        users: top(USERS, (u) => [u.name, u.email], (u) => u.name),
        course_templates: top(COURSES.map((c) => ({ id: c[0] + 100, course_code: c[1], name: c[2] })), (t) => [t.course_code, t.name], (t) => t.name),
        course_instances: top(instances, (i) => [i.instance_name, i.course_code, i.course_name, i.teacher_name], (i) => i.course_name),
        lectures: top(lectures, (l) => [l.title], (l) => l.title),
    };
}

/** Every enrolled student has a "with progress" row in the teacher's page as it is today. */
export const TEACHER_COURSE = {
    title: 'Data Structures',
    label: 'CS201 · Batch A',
    stats: { enrolled: 180, active: 148, chapters: 6, lectures: 42 },
    chapter: { number: 1, name: 'Lists, stacks and queues', lectures: ['Linked lists', 'Stacks and queues'] },
};
