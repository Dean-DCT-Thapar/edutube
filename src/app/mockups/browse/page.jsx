"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import SearchRounded from "@mui/icons-material/SearchRounded";
import BookmarkAddedOutlined from "@mui/icons-material/BookmarkAddedOutlined";
import { Shell, Thumb, Bar } from "../_lib/ui";
import { courses, courseProgress, teacherOf, totalSeconds, fmtLong, plural } from "../_lib/seed";

const DEPTS = ["All", "Saved", "CSED", "ECED", "Mathematics"];

function CourseCard({ c }) {
  const p = courseProgress(c);
  const empty = p.total === 0;
  return (
    <Link href={`/mockups/course-overview/${c.id}`} className="mk-card group flex flex-col overflow-hidden">
      <div className="p-3 pb-0"><Thumb course={c} title={c.name} pct={p.enrolled ? p.pct : null} /></div>
      <div className="flex flex-1 flex-col p-4 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mk-chip">{c.code}</span>
          <span className="text-xs text-[--ink-3]">{c.dept} · Sem {c.semester}</span>
          {p.enrolled && <span className="mk-chip mk-chip-pri ml-auto"><BookmarkAddedOutlined sx={{ fontSize: 14 }} />Saved</span>}
        </div>
        <h3 className="mt-2 font-semibold leading-snug group-hover:underline">{c.name}</h3>
        <p className="mt-0.5 text-sm text-[--ink-2]">{teacherOf(c).name}</p>
        <p className="mt-2 line-clamp-2 text-sm text-[--ink-2]">{c.desc}</p>
        <div className="mt-auto pt-4">
          {empty ? (
            <span className="mk-chip">No lectures yet</span>
          ) : p.enrolled && p.pct > 0 ? (
            <div className="flex items-center gap-3 text-xs text-[--ink-2]"><Bar pct={p.pct} className="flex-1" /><span>{p.pct}% watched</span></div>
          ) : (
            <p className="text-xs text-[--ink-3]">{plural(p.total, "lecture")} · {fmtLong(totalSeconds(c))}</p>
          )}
        </div>
      </div>
    </Link>
  );
}

export default function BrowseMockup() {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("All");
  const [sort, setSort] = useState("relevance");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    let r = courses.filter((c) => {
      if (dept === "Saved" && !courseProgress(c).enrolled) return false;
      if (!["All", "Saved"].includes(dept) && c.dept !== dept) return false;
      return !t || `${c.name} ${c.code} ${teacherOf(c).name} ${c.desc}`.toLowerCase().includes(t);
    });
    if (sort === "az") r = [...r].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "sem") r = [...r].sort((a, b) => a.semester - b.semester);
    // Courses with no lectures go last, never first.
    return [...r].sort((a, b) => (courseProgress(a).total === 0) - (courseProgress(b).total === 0));
  }, [q, dept, sort]);

  return (
    <Shell role="student" active="browse">
      <div className="mx-auto max-w-[1200px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <h1 className="text-2xl font-semibold sm:text-[28px]">Browse courses</h1>
        <p className="mt-1 text-sm text-[--ink-2]">Watch any lecture without saving. Saving a course keeps it on your home page.</p>

        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative block lg:w-96">
            <span className="sr-only">Search courses</span>
            <SearchRounded fontSize="small" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[--ink-3]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} className="mk-input pl-10" placeholder="Course name, code or teacher" />
          </label>
          <div className="mk-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0" role="group" aria-label="Filter by department">
            {DEPTS.map((d) => <button key={d} type="button" className="mk-filter" aria-pressed={dept === d} onClick={() => setDept(d)}>{d}</button>)}
          </div>
          <label className="flex items-center gap-2 text-sm text-[--ink-2] lg:ml-auto">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="mk-input h-9 w-auto py-0 pr-8">
              <option value="relevance">Recently updated</option>
              <option value="az">Name A–Z</option>
              <option value="sem">Semester</option>
            </select>
          </label>
        </div>

        <p className="mt-5 text-sm text-[--ink-3]" aria-live="polite">{plural(list.length, "course")}</p>
        {list.length ? (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((c) => <CourseCard key={c.id} c={c} />)}</div>
        ) : (
          <div className="mk-card mt-3 px-6 py-12 text-center">
            <p className="font-semibold">No courses match “{q}”</p>
            <p className="mt-1 text-sm text-[--ink-2]">Try a course code like UCS405, or clear the filters.</p>
            <button type="button" className="mk-btn mk-btn-sec mt-4" onClick={() => { setQ(""); setDept("All"); }}>Clear search and filters</button>
          </div>
        )}
      </div>
    </Shell>
  );
}
