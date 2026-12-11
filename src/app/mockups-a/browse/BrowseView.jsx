"use client";

import { useMemo, useState } from "react";
import TuneOutlined from "@mui/icons-material/TuneOutlined";
import KeyboardArrowDownOutlined from "@mui/icons-material/KeyboardArrowDownOutlined";
import { Shell } from "../_lib/shell";
import { CourseCard } from "../_lib/cards";
import { courses, departments, flatLectures, plural, teacherOf } from "../_lib/data";

const SORTS = ["Recently updated", "Course code", "Name"];
const ORDER = ["Today", "Yesterday", "2 days ago", "3 days ago", "4 days ago", "Last week"];

function matches(c, q) {
  if (!q) return true;
  const hay = [c.code, c.name, c.desc, teacherOf(c).name, ...flatLectures(c).map((l) => l.title), ...c.chapters.map((ch) => ch.name)]
    .join(" ")
    .toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((w) => hay.includes(w));
}

export default function BrowseView({ initialQuery = "", initialDept = "All", initialFilters = false }) {
  const [dept, setDept] = useState(initialDept);
  const [sort, setSort] = useState(0);
  const [showFilters, setShowFilters] = useState(initialFilters);
  const q = initialQuery.trim();

  const list = useMemo(() => {
    const out = courses.filter((c) => (dept === "All" || c.dept === dept) && matches(c, q));
    if (sort === 0) out.sort((a, b) => ORDER.indexOf(a.updated) - ORDER.indexOf(b.updated));
    if (sort === 1) out.sort((a, b) => a.code.localeCompare(b.code));
    if (sort === 2) out.sort((a, b) => a.name.localeCompare(b.name));
    return out;
  }, [dept, sort, q]);

  return (
    <Shell active="browse">
      <div style={{ paddingTop: 16 }}>
        <h1 className="t-24">{q ? `Results for “${q}”` : "Browse courses"}</h1>
      </div>

      <div className="a-toolbar">
        <div className="a-chips" role="group" aria-label="Department">
          {["All", ...departments].map((d) => (
            <button key={d} type="button" className="a-chip" aria-pressed={dept === d} onClick={() => setDept(d)}>
              {d}
            </button>
          ))}
        </div>
        <div className="a-toolbar-end">
          <button type="button" className="a-chip" onClick={() => setSort((sort + 1) % SORTS.length)}>
            {SORTS[sort]}
            <KeyboardArrowDownOutlined />
          </button>
          <button type="button" className="a-chip" aria-pressed={showFilters} onClick={() => setShowFilters(!showFilters)}>
            <TuneOutlined />
            Filters
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="a-filters">
          {[
            ["Course code", "e.g. UCS405"],
            ["Teacher name", "e.g. Neha Gupta"],
            ["Chapter", "e.g. Normalisation"],
            ["Tags", "e.g. exam, lab"],
          ].map(([label, ph]) => (
            <div className="a-field" key={label}>
              <label htmlFor={`f-${label}`}>{label}</label>
              <input id={`f-${label}`} className="a-input" placeholder={ph} />
            </div>
          ))}
        </div>
      )}

      {list.length ? (
        <>
          <p className="a-count" style={{ margin: "-8px 0 16px" }}>
            {plural(list.length, "course")}
          </p>
          <div className="a-grid">
            {list.map((c) => (
              <CourseCard key={c.id} course={c} />
            ))}
          </div>
        </>
      ) : (
        <div className="a-empty">
          <p className="t-16" style={{ fontWeight: 600 }}>
            No courses match “{q}”
          </p>
          <p className="muted">Try a course code like UCS405, a teacher&apos;s name, or fewer words.</p>
        </div>
      )}
    </Shell>
  );
}
