// Mock data for the /mockups pages. NOT real data, and nothing here is fetched.
//
// Course CS101A, its chapters and lectures, "Dr. Alice Johnson", "John Doe" and the
// "System Administrator" come from edutube-backend/scripts/seed.js. The other courses
// and people are the fictional demo seed used by the 2026-12-11 UI/UX audit, with
// more lectures added so the layouts can be judged at a realistic size.
// Every name and address is invented; emails are @example.com.

export const people = {
  student: { name: "John Doe", first: "John", email: "john@example.com", initials: "JD", role: "Student" },
  teacher: { name: "Dr. Alice Johnson", first: "Alice", email: "alice@example.com", initials: "AJ", role: "Teacher" },
  admin: { name: "System Administrator", first: "Admin", email: "admin@example.com", initials: "SA", role: "Admin" },
};

export const teachers = [
  { id: 1, name: "Dr. Alice Johnson", email: "alice@example.com", dept: "CSED" },
  { id: 2, name: "Prof. Neha Gupta", email: "neha@example.com", dept: "CSED" },
  { id: 3, name: "Dr. Rohan Mehta", email: "rohan@example.com", dept: "ECED" },
];

export const students = [
  { id: 11, name: "John Doe", email: "john@example.com", roll: "Demo-01" },
  { id: 12, name: "Priya Sharma", email: "priya@example.com", roll: "Demo-02" },
];

const L = (title, min, sec = 0, desc = "") => ({ title, dur: min * 60 + sec, desc });

// hue: the thumbnail gradient family (all kept dark enough for white text).
export const courses = [
  {
    id: 1, code: "CS101A", name: "Introduction to Programming", teacherId: 1, instance: "Morning Batch",
    dept: "CSED", semester: 1, hue: "navy",
    desc: "Learn the fundamentals of programming with JavaScript.",
    chapters: [
      { name: "Getting Started", desc: "Environment setup and the first lesson.", lectures: [
        L("Welcome to EduTube", 3, 35, "A short overview of the course structure."),
        L("Variables and Data Types", 10, 40, "Strings, numbers, booleans, and how to store values."),
      ] },
      { name: "Control Flow", desc: "Conditions and loops.", lectures: [
        L("If Statements and Loops", 13, 0, "Branching logic and repeated execution."),
      ] },
    ],
  },
  {
    id: 2, code: "UCS405", name: "Database Management Systems", teacherId: 2, instance: "Section A",
    dept: "CSED", semester: 4, hue: "teal",
    desc: "Relational model, SQL, normalisation and transactions.",
    chapters: [
      { name: "Relational Model", desc: "Tables, keys and the algebra behind SQL.", lectures: [
        L("Why databases?", 12, 10), L("Relations, tuples and keys", 18, 25), L("Relational algebra", 22, 5),
      ] },
      { name: "SQL", desc: "Querying and changing data.", lectures: [
        L("SELECT, WHERE and ORDER BY", 15, 0, "Filtering and sorting rows, with worked examples on a student-course schema."),
        L("Joins in practice", 21, 40), L("GROUP BY and aggregates", 17, 20), L("Subqueries and views", 19, 0),
      ] },
      { name: "Normalisation", desc: "Designing schemas that don't repeat themselves.", lectures: [
        L("Functional dependencies", 16, 30), L("1NF to BCNF", 24, 10),
      ] },
      { name: "Transactions", desc: "ACID, locking and recovery.", lectures: [
        L("ACID properties", 14, 0), L("Concurrency control", 20, 45),
      ] },
    ],
  },
  {
    id: 3, code: "UCS503", name: "Software Engineering", teacherId: 2, instance: "Section B",
    dept: "CSED", semester: 5, hue: "indigo",
    desc: "Requirements, design, testing and agile project management.",
    chapters: [
      { name: "Foundations", desc: "", lectures: [L("What is software engineering?", 15, 0), L("Process models", 20, 0)] },
      { name: "Requirements", desc: "", lectures: [L("Eliciting requirements", 18, 30), L("Use cases and user stories", 16, 0)] },
      { name: "Design and Testing", desc: "", lectures: [L("Design principles", 22, 0), L("Unit and integration testing", 19, 15)] },
    ],
  },
  {
    id: 4, code: "UCS301", name: "Data Structures", teacherId: 3, instance: "Section A",
    dept: "CSED", semester: 3, hue: "plum",
    desc: "Arrays, linked lists, trees, graphs and their complexity.",
    chapters: [
      { name: "Linear Structures", desc: "", lectures: [L("Arrays and complexity", 18, 0), L("Linked lists", 21, 0), L("Stacks and queues", 17, 30)] },
      { name: "Trees", desc: "", lectures: [L("Binary trees", 19, 0), L("Binary search trees", 23, 0)] },
    ],
  },
  {
    id: 5, code: "UMA202", name: "Discrete Mathematics", teacherId: 3, instance: "Section C",
    dept: "Mathematics", semester: 3, hue: "green",
    desc: "Logic, sets, relations, combinatorics and graph theory for computer science students.",
    chapters: [
      { name: "Logic", desc: "", lectures: [L("Propositional logic", 16, 0), L("Predicates and quantifiers", 18, 0)] },
      { name: "Counting", desc: "", lectures: [L("Permutations and combinations", 20, 0), L("Pigeonhole principle", 12, 0)] },
    ],
  },
  {
    // Deliberately empty, as in the audit: shows the "no lectures yet" state.
    id: 6, code: "UEC301", name: "Digital Electronics", teacherId: 3, instance: "Section A",
    dept: "ECED", semester: 3, hue: "maroon",
    desc: "Boolean algebra, combinational and sequential circuits.",
    chapters: [],
  },
];

// The student's progress. Lectures are keyed "chapter.lecture", 1-based.
export const progress = {
  1: { done: ["1.1", "1.2"], at: { key: "2.1", t: 95 }, lastWatched: "Yesterday" },
  2: { done: ["1.1", "1.2", "1.3", "2.1"], at: { key: "2.2", t: 252 }, lastWatched: "2 hours ago" },
  3: { done: [], at: null, lastWatched: null },
};
export const enrolledIds = [2, 1, 3];

export const teacherOf = (c) => teachers.find((t) => t.id === c.teacherId);
export const courseById = (id) => courses.find((c) => c.id === Number(id));
export const lectureCount = (c) => c.chapters.reduce((n, ch) => n + ch.lectures.length, 0);
export const totalSeconds = (c) => c.chapters.reduce((n, ch) => n + ch.lectures.reduce((m, l) => m + l.dur, 0), 0);

export function lectureAt(c, key) {
  const [ci, li] = String(key).split(".").map(Number);
  const ch = c.chapters[ci - 1];
  const lec = ch?.lectures[li - 1];
  return lec ? { ...lec, key: `${ci}.${li}`, ci, li, chapter: ch } : null;
}

export function flatLectures(c) {
  return c.chapters.flatMap((ch, ci) => ch.lectures.map((l, li) => ({ ...l, key: `${ci + 1}.${li + 1}`, ci: ci + 1, li: li + 1, chapter: ch })));
}

export function courseProgress(c) {
  const p = progress[c.id];
  const total = lectureCount(c);
  const done = p ? p.done.length : 0;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0, at: p?.at || null, lastWatched: p?.lastWatched || null, enrolled: enrolledIds.includes(c.id) };
}

export function fmt(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function fmtLong(sec) {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m} min`;
}

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// New lectures in the student's department, for the home page shelf.
export const newInDept = [
  { courseId: 2, key: "4.2", when: "Today" },
  { courseId: 4, key: "2.2", when: "Yesterday" },
  { courseId: 3, key: "3.2", when: "2 days ago" },
  { courseId: 5, key: "2.2", when: "3 days ago" },
];

export const courseRequests = [
  { id: 31, course: "Operating Systems (UCS303)", by: "Prof. Neha Gupta", lectures: 14, when: "Today, 10:20" },
  { id: 32, course: "Signals and Systems (UEC401)", by: "Dr. Rohan Mehta", lectures: 9, when: "Yesterday" },
];

export const notes = [
  { t: 74, text: "Inner join keeps only matching rows on both sides." },
  { t: 205, text: "LEFT JOIN: unmatched rows from the left table get NULLs. Likely exam question." },
];

// Students as the admin sees them. John Doe is the seed student (his numbers match
// the student pages); "Student A".. are obviously made-up fixtures.
export const adminStudents = [
  { id: 11, name: "John Doe", email: "john@example.com", roll: "Demo-01", joined: "12 Aug 2026", lastSeen: "2 hours ago", device: "Phone" },
  { id: 12, name: "Priya Sharma", email: "priya@example.com", roll: "Demo-02", joined: "14 Aug 2026", lastSeen: "Yesterday", device: "Laptop" },
  ...["A", "B", "C", "D", "E", "F"].map((x, i) => ({
    id: 20 + i, name: `Student ${x}`, email: `student.${x.toLowerCase()}@example.com`, roll: `Demo-1${i}`,
    joined: `${3 + i} Sep 2026`, lastSeen: ["Today", "3 days ago", "Today", "Last week", "Yesterday", "Today"][i], device: ["Phone", "Phone", "Laptop", "Tablet", "Phone", "Laptop"][i],
  })),
];
