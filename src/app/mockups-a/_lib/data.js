// Made-up data for the /mockups-a pages. Nothing here is fetched or real.
//
// CS101A, its lectures, "Dr. Alice Johnson" and "John Doe" come from
// edutube-backend/scripts/seed.js. The other courses and teachers are the fictional
// demo set used by the first mockups (edutube#4), with a few more lectures so the
// layouts can be judged at a realistic size. Emails are @example.com.
//
// `frame` describes what the lecture's first video frame shows. In the real app the
// thumbnail is the YouTube frame of the lecture; here it is drawn by Frame.jsx.

export const student = {
  id: 11,
  name: "John Doe",
  first: "John",
  email: "john@example.com",
  role: "Student",
  joined: "August 2026",
  // The saved avatar: a style plus a seed string (see avatar.js).
  avatar: { style: "notionists", seed: "john@example.com", neutral: true },
};

// The seed's admin account (edutube-backend/scripts/seed.js).
export const admin = {
  name: "System Administrator",
  email: "admin@edutube.com",
  role: "Admin",
  avatar: { style: "initials", seed: "admin@edutube.com" },
};

export const teachers = [
  { id: 1, name: "Dr. Alice Johnson", dept: "CSED", avatar: { style: "notionists", seed: "alice@example.com", neutral: true } },
  { id: 2, name: "Prof. Neha Gupta", dept: "CSED", avatar: { style: "notionists", seed: "neha@example.com", neutral: true } },
  { id: 3, name: "Dr. Rohan Mehta", dept: "ECED", avatar: { style: "notionists", seed: "rohan@example.com", neutral: true } },
];

const L = (title, min, sec = 0, frame = null, desc = "") => ({ title, dur: min * 60 + sec, frame, desc });

const code = (...lines) => ({ kind: "code", lines });
const slide = (...bullets) => ({ kind: "slide", bullets });
const board = (kind, ...lines) => ({ kind: "board", drawing: kind, lines });

// `look` is the course's recording style: code (screen recording of an editor),
// slides (a slide deck), board (a document camera on a board) or terminal.
export const courses = [
  {
    id: 1, code: "CS101A", name: "Introduction to Programming", teacherId: 1, instance: "Morning Batch",
    dept: "CSED", semester: 1, look: "code", updated: "3 days ago",
    desc: "Learn the fundamentals of programming with JavaScript.",
    chapters: [
      { name: "Getting Started", desc: "Environment setup and the first lesson.", lectures: [
        L("Welcome to EduTube", 3, 35, code("// CS101A: Introduction to Programming", "// Lecture 1: Welcome", "", "console.log(\"Hello, EduTube\");"), "A short overview of the course structure."),
        L("Variables and Data Types", 10, 40, code("let name = \"Ada\";", "const year = 2026;", "let enrolled = true;", "", "typeof name;   // \"string\"", "typeof year;   // \"number\""), "Strings, numbers, booleans, and how to store values."),
      ] },
      { name: "Control Flow", desc: "Conditions and loops.", lectures: [
        L("If Statements and Loops", 13, 0, code("for (let i = 1; i <= 5; i++) {", "  if (i % 2 === 0) {", "    console.log(i, \"is even\");", "  } else {", "    console.log(i, \"is odd\");", "  }", "}"), "Branching logic and repeated execution."),
      ] },
    ],
  },
  {
    id: 2, code: "UCS405", name: "Database Management Systems", teacherId: 2, instance: "Section A",
    dept: "CSED", semester: 4, look: "slides", tint: "#1f5f5b", updated: "Today",
    desc: "The relational model, SQL, normalisation and transactions, with a running example of a university's student and course records.",
    chapters: [
      { name: "Relational Model", desc: "Tables, keys and the algebra behind SQL.", lectures: [
        L("Why databases?", 12, 10, slide("Files vs. a DBMS", "Redundancy and inconsistency", "Concurrent access")),
        L("Relations, tuples and keys", 18, 25, slide("Relation = table, tuple = row", "Super key, candidate key, primary key", "Foreign keys link relations")),
        L("Relational algebra", 22, 5, slide("σ selection, π projection", "⋈ join, ∪ union, − difference", "Every SQL query maps to these")),
      ] },
      { name: "SQL", desc: "Querying and changing data.", lectures: [
        L("SELECT, WHERE and ORDER BY", 15, 0, slide("SELECT name, cgpa FROM student", "WHERE branch = 'COE'", "ORDER BY cgpa DESC"), "Filtering and sorting rows, with worked examples on a student-course schema."),
        L("Joins in practice", 21, 40, slide("INNER JOIN keeps matching rows", "LEFT JOIN keeps every left row", "Join on keys, not on names"), "Inner, left and self joins on the student and enrolment tables, and the mistakes that produce duplicate rows."),
        L("GROUP BY and aggregates", 17, 20, slide("COUNT, SUM, AVG, MIN, MAX", "GROUP BY splits rows into groups", "HAVING filters the groups")),
        L("Subqueries and views", 19, 0, slide("A query inside a query", "IN, EXISTS and correlated subqueries", "Views as saved queries")),
      ] },
      { name: "Normalisation", desc: "Designing schemas that don't repeat themselves.", lectures: [
        L("Functional dependencies", 16, 30, slide("X → Y: X decides Y", "Armstrong's axioms", "Closure of an attribute set")),
        L("1NF to BCNF", 24, 10, slide("1NF: atomic values", "2NF and 3NF: no partial or transitive deps", "BCNF: every determinant is a key")),
      ] },
      { name: "Transactions", desc: "ACID, locking and recovery.", lectures: [
        L("ACID properties", 14, 0, slide("Atomicity, Consistency", "Isolation, Durability", "What a crash mid-transfer looks like")),
        L("Concurrency control", 20, 45, slide("Lost update and dirty read", "Two-phase locking", "Deadlock and how to break it")),
      ] },
    ],
  },
  {
    id: 3, code: "UCS503", name: "Software Engineering", teacherId: 2, instance: "Section B",
    dept: "CSED", semester: 5, look: "slides", tint: "#4b3f7a", updated: "Today",
    desc: "Requirements, design, testing and agile project management.",
    chapters: [
      { name: "Foundations", desc: "", lectures: [
        L("What is software engineering?", 15, 0, slide("Programs vs. products", "Cost of change over time", "The course project")),
        L("Process models", 20, 0, slide("Waterfall and V-model", "Iterative and incremental", "Scrum in one slide")),
      ] },
      { name: "Requirements", desc: "", lectures: [
        L("Eliciting requirements", 18, 30, slide("Interviews and observation", "Functional vs. non-functional", "Writing testable requirements")),
        L("Use cases and user stories", 16, 0, slide("Actor, goal, main flow", "As a … I want … so that …", "Acceptance criteria")),
      ] },
      { name: "Design and Testing", desc: "", lectures: [
        L("Design principles", 22, 0, slide("Cohesion and coupling", "Single responsibility", "Design for change")),
        L("Unit and integration testing", 19, 15, slide("What a unit test checks", "Test doubles: stubs and mocks", "Integration tests at the seams")),
      ] },
    ],
  },
  {
    id: 4, code: "UCS301", name: "Data Structures", teacherId: 3, instance: "Section A",
    dept: "CSED", semester: 3, look: "board", updated: "Yesterday",
    desc: "Arrays, linked lists, trees, graphs and how to reason about their cost.",
    chapters: [
      { name: "Linear Structures", desc: "", lectures: [
        L("Arrays and complexity", 18, 0, board("array", "Arrays: O(1) access", "insert in middle: O(n)")),
        L("Linked lists", 21, 0, board("list", "Singly linked list", "insert at head: O(1)")),
        L("Stacks and queues", 17, 30, board("stack", "Stack: LIFO", "push / pop: O(1)")),
      ] },
      { name: "Trees", desc: "", lectures: [
        L("Binary trees", 19, 0, board("tree", "Binary tree", "height h, at most 2^(h+1) − 1 nodes")),
        L("Binary search trees", 23, 0, board("bst", "BST: left < root < right", "search: O(h)")),
      ] },
    ],
  },
  {
    id: 5, code: "UMA202", name: "Discrete Mathematics", teacherId: 3, instance: "Section C",
    dept: "Mathematics", semester: 3, look: "board", updated: "4 days ago",
    desc: "Logic, sets, relations, combinatorics and graph theory for computer science students.",
    chapters: [
      { name: "Logic", desc: "", lectures: [
        L("Propositional logic", 16, 0, board("text", "p → q  ≡  ¬p ∨ q", "contrapositive: ¬q → ¬p")),
        L("Predicates and quantifiers", 18, 0, board("text", "∀x P(x)   ∃x Q(x)", "¬∀x P(x) ≡ ∃x ¬P(x)")),
      ] },
      { name: "Counting", desc: "", lectures: [
        L("Permutations and combinations", 20, 0, board("text", "nPr = n! / (n − r)!", "nCr = n! / r!(n − r)!")),
        L("Pigeonhole principle", 12, 0, board("text", "n + 1 pigeons, n holes", "⇒ some hole has two")),
      ] },
    ],
  },
  {
    // Deliberately empty: shows the "no lectures yet" state.
    id: 6, code: "UEC301", name: "Digital Electronics", teacherId: 3, instance: "Section A",
    dept: "ECED", semester: 3, look: "slides", updated: "Last week",
    desc: "Boolean algebra, combinational and sequential circuits.",
    chapters: [],
  },
  {
    id: 7, code: "UCS303", name: "Operating Systems", teacherId: 2, instance: "Section A",
    dept: "CSED", semester: 3, look: "terminal", updated: "2 days ago",
    desc: "Processes, threads, scheduling, memory management and file systems, with demos on Linux.",
    chapters: [
      { name: "Processes", desc: "", lectures: [
        L("Processes and system calls", 22, 0, { kind: "terminal", lines: ["$ ps -o pid,ppid,stat,cmd", "  PID  PPID STAT CMD", " 2140  2102 Ss   -bash", " 2231  2140 R+   ps -o pid,ppid,stat,cmd", "$ strace -c ls > /dev/null"] }),
        L("fork, exec and wait", 18, 40, { kind: "terminal", lines: ["$ gcc fork.c -o fork && ./fork", "parent 2301: started child 2302", "child 2302: hello", "parent 2301: child exited (0)"] }),
      ] },
      { name: "Scheduling", desc: "", lectures: [
        L("CPU scheduling", 24, 0, { kind: "terminal", lines: ["$ ./sched --policy rr --quantum 4", "P1  P2  P3  P1  P3  P1", "avg waiting time: 5.67", "avg turnaround:  11.33"] }),
      ] },
    ],
  },
  {
    id: 8, code: "UEC401", name: "Signals and Systems", teacherId: 3, instance: "Section B",
    dept: "ECED", semester: 4, look: "slides", tint: "#6a3b2a", updated: "Last week",
    desc: "Continuous and discrete signals, LTI systems, convolution and the Fourier transform.",
    chapters: [
      { name: "Signals", desc: "", lectures: [
        L("Classifying signals", 17, 0, { kind: "plot", title: "Classifying signals", wave: "sine" }),
        L("Sampling", 21, 0, { kind: "plot", title: "Sampling", wave: "samples" }),
      ] },
      { name: "LTI systems", desc: "", lectures: [
        L("Convolution", 25, 30, { kind: "plot", title: "Convolution", wave: "pulse" }),
      ] },
    ],
  },
];

// The student's progress. Lectures are keyed "chapter.lecture", 1-based.
export const progress = {
  2: { done: ["1.1", "1.2", "1.3", "2.1"], at: { key: "2.2", t: 812 }, lastWatched: "2 hours ago" },
  1: { done: ["1.1", "1.2"], at: { key: "2.1", t: 95 }, lastWatched: "Yesterday" },
  4: { done: ["1.1"], at: { key: "1.2", t: 610 }, lastWatched: "3 days ago" },
  3: { done: [], at: null, lastWatched: null },
};
export const enrolledIds = [2, 1, 4, 3];

// Recently added lectures in the student's courses and department, newest first.
export const recentlyAdded = [
  { courseId: 2, key: "4.2", when: "Today" },
  { courseId: 3, key: "3.2", when: "Today" },
  { courseId: 7, key: "2.1", when: "2 days ago" },
  { courseId: 4, key: "2.2", when: "Yesterday" },
  { courseId: 5, key: "2.2", when: "4 days ago" },
  { courseId: 8, key: "2.1", when: "Last week" },
];

export const teacherOf = (c) => teachers.find((t) => t.id === c.teacherId);
export const courseById = (id) => courses.find((c) => c.id === Number(id));
export const lectureCount = (c) => c.chapters.reduce((n, ch) => n + ch.lectures.length, 0);
export const totalSeconds = (c) => c.chapters.reduce((n, ch) => n + ch.lectures.reduce((m, l) => m + l.dur, 0), 0);

export function flatLectures(c) {
  return c.chapters.flatMap((ch, ci) =>
    ch.lectures.map((l, li) => ({ ...l, key: `${ci + 1}.${li + 1}`, ci: ci + 1, li: li + 1, chapter: ch, course: c })),
  );
}

export function lectureAt(c, key) {
  return flatLectures(c).find((l) => l.key === String(key)) || null;
}

export function courseProgress(c) {
  const p = progress[c.id];
  const total = lectureCount(c);
  const done = p ? p.done.length : 0;
  return {
    total,
    done,
    pct: total ? Math.round((done / total) * 100) : 0,
    at: p?.at || null,
    lastWatched: p?.lastWatched || null,
    enrolled: enrolledIds.includes(c.id),
  };
}

// State of one lecture for the student: "done", "current" (part-watched) or null.
export function lectureState(c, key) {
  const p = progress[c.id];
  if (!p) return null;
  if (p.done.includes(key)) return "done";
  if (p.at?.key === key) return "current";
  return null;
}

// The lecture to resume, or the first unwatched one.
export function nextLecture(c) {
  const p = progress[c.id];
  const all = flatLectures(c);
  if (p?.at) return { lecture: lectureAt(c, p.at.key), t: p.at.t };
  const first = all.find((l) => !p?.done.includes(l.key));
  return first ? { lecture: first, t: 0 } : null;
}

export function fmt(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export function fmtLong(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Short label for a course in the sidebar tile, e.g. "DB" for Database Management Systems.
export function courseMonogram(c) {
  const words = c.name.split(/\s+/).filter((w) => !/^(to|of|and|the)$/i.test(w));
  return (words[0][0] + (words[1]?.[0] || "")).toUpperCase();
}

export const departments = ["CSED", "ECED", "Mathematics"];
