// Made-up analytics fixtures for the admin and teacher insight mockups.
// Nothing here is measured: the shapes are invented to judge the layout.

// Small deterministic generator, so every render (and every screenshot) matches.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export const PERIODS = [
  { key: "7d", label: "7 days", days: 7 },
  { key: "30d", label: "30 days", days: 30 },
  { key: "sem", label: "This semester", days: 112 },
  { key: "exam", label: "Exam weeks", days: 14 },
  { key: "custom", label: "Custom", days: 30 },
];

export const KPIS = {
  "7d": [
    { label: "Active students", value: "412", delta: 12 },
    { label: "Watch time", value: "1,284 h", delta: 8 },
    { label: "Lectures finished", value: "3,906", delta: 15 },
    { label: "New sign-ups", value: "38", delta: -5 },
    { label: "Avg. session", value: "24 min", delta: 2 },
  ],
};
KPIS["30d"] = [
  { label: "Active students", value: "1,046", delta: 9 },
  { label: "Watch time", value: "4,920 h", delta: 6 },
  { label: "Lectures finished", value: "14,210", delta: 11 },
  { label: "New sign-ups", value: "164", delta: 21 },
  { label: "Avg. session", value: "23 min", delta: -1 },
];
KPIS.sem = KPIS["30d"].map((k, i) => ({ ...k, value: ["1,388", "17,640 h", "48,102", "902", "22 min"][i], delta: null }));
KPIS.exam = KPIS["7d"].map((k, i) => ({ ...k, value: ["1,120", "2,310 h", "6,840", "12", "41 min"][i], delta: [64, 80, 52, -70, 70][i] }));
KPIS.custom = KPIS["30d"];

// Hour x weekday: minutes watched, evenings and late nights, heavier in exam weeks.
export function heatmap(mode = "all") {
  const r = rng(mode === "exam" ? 7 : mode === "teach" ? 11 : 3);
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return days.map((d, di) => ({
    day: d,
    hours: Array.from({ length: 24 }, (_, h) => {
      const evening = Math.exp(-((h - 21) ** 2) / 8);
      const afternoon = 0.45 * Math.exp(-((h - 15) ** 2) / 6);
      const late = mode === "exam" ? 0.8 * Math.exp(-((((h + 24 - 1) % 24) - 0) ** 2) / 3) : 0.15 * Math.exp(-((((h + 24 - 1) % 24)) ** 2) / 3);
      const night = h >= 3 && h <= 7 ? 0.02 : 0;
      const weekend = di >= 5 ? (mode === "exam" ? 1.1 : 0.7) : 1;
      const v = (evening + afternoon + late + night) * weekend * (0.8 + r() * 0.4);
      return Math.round(v * (mode === "exam" ? 260 : 150));
    }),
  }));
}

// "Today" for every mockup, so screenshots never drift.
export const TODAY = Date.UTC(2026, 11, 11);
export const SEMESTER = { name: "Jul – Dec 2026", from: "2026-07-20", to: "2026-12-18" };
export const EXAM_WEEKS = [
  { name: "Mid-semester exams", from: "2026-09-21", to: "2026-09-27" },
  { name: "End-semester exams", from: "2026-12-04", to: "2026-12-18" },
];
// Tracking starts with this release; earlier days are rebuilt from watch history.
export const TRACKING_FROM = "2026-10-01";
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
export const dayLabel = (ms) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const isExam = (ms) => EXAM_WEEKS.some((e) => iso(ms) >= e.from && iso(ms) <= e.to);

// Daily active students for the last `days` days: exam weeks shaded, early days estimated.
export function dailyActive(days) {
  const r = rng(days + 5);
  return Array.from({ length: days }, (_, i) => {
    const ms = TODAY - (days - 1 - i) * 864e5;
    const dow = new Date(ms).getUTCDay();
    const exam = isExam(ms);
    let v = 300 + i * (days > 60 ? 1.2 : 2) + (dow === 0 || dow === 6 ? -70 : 0) + r() * 60;
    if (exam) v *= 1.7;
    return { v: Math.round(v), band: exam, dashed: iso(ms) < TRACKING_FROM, label: dayLabel(ms) };
  });
}

export const studentKpis = [
  { label: "Sign-ups", value: "164", delta: 21 },
  { label: "Active per day", value: "318", delta: 7 },
  { label: "Active per week", value: "1,046", delta: 9 },
  { label: "Shared-link opens", value: "2,412", delta: 34 },
];
export const returning = { returning: 81, new: 19 };
export const devices = [
  { label: "Phone", pct: 68 },
  { label: "Laptop", pct: 29 },
  { label: "Tablet", pct: 3 },
];

// Last admin look-ups of single students (an audit trail, newest first).
export const lookups = [
  { who: "System Administrator", student: "Student C", when: "Today, 10:12", why: "Asked about missing progress" },
  { who: "System Administrator", student: "John Doe", when: "Today, 09:40", why: "" },
  { who: "System Administrator", student: "Student A", when: "Yesterday, 16:05", why: "Teacher query" },
  { who: "System Administrator", student: "Priya Sharma", when: "8 Dec, 11:30", why: "" },
];

// One student's last 30 days, minutes per day.
export function studentDays(id) {
  const r = rng(Number(id) || 1);
  return Array.from({ length: 30 }, (_, i) => {
    const ms = TODAY - (29 - i) * 864e5;
    return { v: r() < 0.25 ? 0 : Math.round(10 + r() * (isExam(ms) ? 95 : 55)), label: dayLabel(ms) };
  });
}
export const studentTimeline = [
  { when: "Today, 18:42", what: "Watched UCS405 2.2 Joins in practice to 4:12" },
  { when: "Today, 18:20", what: "Finished UCS405 2.1 SELECT, WHERE and ORDER BY" },
  { when: "Today, 18:02", what: "Searched “joins”" },
  { when: "Yesterday, 22:15", what: "Watched CS101A 2.1 to 1:35" },
  { when: "Yesterday, 21:50", what: "Opened a shared link to UCS405 1.3" },
  { when: "6 Dec, 20:10", what: "Saved UCS503 Software Engineering" },
];

// Content
export const topCourses = [
  { id: 2, hours: 1640, students: 412, completion: 46 },
  { id: 4, hours: 1105, students: 298, completion: 38 },
  { id: 1, hours: 940, students: 355, completion: 61 },
  { id: 3, hours: 612, students: 204, completion: 22 },
  { id: 5, hours: 388, students: 141, completion: 30 },
];
export const topLectures = [
  { course: 2, key: "2.2", hours: 310, views: 940 },
  { course: 2, key: "2.1", hours: 284, views: 1012 },
  { course: 4, key: "2.2", hours: 260, views: 702 },
  { course: 1, key: "1.1", hours: 198, views: 1210 },
  { course: 2, key: "4.2", hours: 176, views: 488 },
];
// Share of viewers still watching at each tenth of the lecture.
export const dropoff = [100, 88, 81, 77, 74, 66, 63, 61, 58, 52, 47];
export const noViews = [
  { what: "UEC301 Digital Electronics · Section A", note: "No lectures yet" },
  { what: "UMA202 Discrete Mathematics · Section C", note: "No views in 30 days" },
];
export const cantPlay = [
  { what: "UCS301 2.1 Binary trees", note: "Video is private on YouTube", since: "3 days" },
  { what: "UCS503 3.1 Design principles", note: "Video was removed", since: "Today" },
  { what: "CS101A 1.2 Variables and Data Types", note: "Embedding turned off", since: "1 week" },
];
export const noResults = [
  { q: "compiler design", n: 41 },
  { q: "operating system notes", n: 27 },
  { q: "dbms unit 5 pyq", n: 19 },
  { q: "signals", n: 12 },
];

// Server: two copies of the backend, never named by host.
export const backends = [
  { name: "Backend copy 1", up: true, version: "v2.14.0", uptime: "3d 4h", cpu: 34, mem: 612, memLimit: 1024, loop: 12, rpm: 840, e5xx: 0.2, p95: 180 },
  { name: "Backend copy 2", up: true, version: "v2.14.0", uptime: "3d 4h", cpu: 71, mem: 902, memLimit: 1024, loop: 48, rpm: 910, e5xx: 1.4, p95: 420 },
];
export const db = { conns: 18, connLimit: 100, p95: 9, size: "1.2 GB", slow: 3 };
export const redis = { mem: 48, memLimit: 256, hit: 94, keys: "12.4k" };
export function serverHistory(range) {
  const n = { "1h": 60, "24h": 96, "7d": 84, "14d": 112 }[range] || 96;
  const r = rng(n);
  return Array.from({ length: n }, (_, i) => {
    const day = Math.sin((i / n) * Math.PI * 2 * (range === "1h" ? 0.2 : range === "24h" ? 1 : range === "7d" ? 7 : 14) - 1.5);
    return { i, rpm: Math.round(900 + day * 600 + r() * 180), p95: Math.round(200 + day * 90 + r() * 70 + (i === Math.round(n * 0.7) ? 380 : 0)) };
  });
}
export const errors = [
  { when: "18:41:07", status: 502, route: "GET /api/courses/2/progress", msg: "Upstream timed out after 10 s", req: "req_7f3a9c21" },
  { when: "18:39:55", status: 500, route: "POST /api/watch-events", msg: "Unique constraint failed on (userId, lectureId)", req: "req_2b81e0d4" },
  { when: "18:12:30", status: 500, route: "GET /api/search?q=…", msg: "Redis connection reset", req: "req_c90d4417" },
  { when: "17:58:02", status: 503, route: "GET /api/courses", msg: "Too many connections in the pool", req: "req_5e6f1a3b" },
];

// Teacher insights for CS101A Morning Batch.
export const instanceInsights = {
  kpis: [
    { label: "Students watching", value: "86", delta: 14 },
    { label: "Watch time (30 days)", value: "212 h", delta: 9 },
    { label: "Finished the course", value: "21%", delta: 4 },
  ],
  lectures: [
    { key: "1.1", views: 142, avgPct: 82 },
    { key: "1.2", views: 118, avgPct: 64 },
    { key: "2.1", views: 77, avgPct: 41 },
  ],
};
