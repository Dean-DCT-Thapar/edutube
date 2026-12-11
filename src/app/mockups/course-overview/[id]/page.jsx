"use client";
import { use, useState } from "react";
import Link from "next/link";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import BookmarkAddedOutlined from "@mui/icons-material/BookmarkAddedOutlined";
import BookmarkBorderRounded from "@mui/icons-material/BookmarkBorderRounded";
import VideoLibraryOutlined from "@mui/icons-material/VideoLibraryOutlined";
import { Shell, Thumb, Bar, Avatar, StatusIcon, lectureState, initialsOf } from "../../_lib/ui";
import { courseById, courseProgress, lectureAt, teacherOf, progress, fmt, fmtLong, totalSeconds, plural } from "../../_lib/seed";

function Chapter({ c, ch, ci, p, open, onToggle }) {
  const keys = ch.lectures.map((_, li) => `${ci}.${li + 1}`);
  const done = keys.filter((k) => p?.done.includes(k)).length;
  const pct = Math.round((done / keys.length) * 100);
  return (
    <section className="border-b border-[--line] last:border-b-0">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[--surface-2] text-sm font-semibold text-[--ink-2]">{ci}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{ch.name}</span>
          <span className="mt-0.5 block text-xs text-[--ink-3]">{done} of {plural(keys.length, "lecture")} watched · {fmtLong(ch.lectures.reduce((n, l) => n + l.dur, 0))}</span>
        </span>
        <span className="hidden w-24 sm:block"><Bar pct={pct} /></span>
        <ExpandMoreRounded className={`text-[--ink-3] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ol className="pb-2">
          {ch.lectures.map((l, li) => {
            const key = `${ci}.${li + 1}`;
            const state = lectureState(p, key);
            return (
              <li key={key}>
                <Link href={`/mockups/course_page/${c.id}?l=${key}`} className={`mk-row flex items-center gap-3 px-4 py-2.5 sm:px-5 ${state === "current" ? "is-current" : ""}`}>
                  <span className="flex w-8 justify-center"><StatusIcon state={state} /></span>
                  <span className="w-8 shrink-0 text-sm text-[--ink-3]">{key}</span>
                  <span className={`min-w-0 flex-1 truncate text-sm ${state === "done" ? "text-[--ink-2]" : "font-medium"}`}>{l.title}</span>
                  {state === "current" && <span className="mk-chip mk-chip-pri hidden sm:inline-flex">Resume at {fmt(p.at.t)}</span>}
                  <span className="w-12 shrink-0 text-right text-xs tabular-nums text-[--ink-3]">{fmt(l.dur)}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function EmptyCourse({ c }) {
  return (
    <div className="mk-card flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[--pri-soft] text-[--pri-ink]"><VideoLibraryOutlined /></span>
      <h2 className="mt-4 text-lg font-semibold">No lectures yet</h2>
      <p className="mt-1 max-w-md text-sm text-[--ink-2]">{teacherOf(c).name} hasn&apos;t added lectures to this course yet. Save it, and new lectures will show on your home page when they arrive.</p>
    </div>
  );
}

export default function CourseOverviewMockup({ params }) {
  const { id } = use(params);
  const c = courseById(id) || courseById(2);
  const p = progress[c.id];
  const cp = courseProgress(c);
  const [saved, setSaved] = useState(cp.enrolled);
  const firstOpen = p?.at ? Number(p.at.key.split(".")[0]) : 1;
  const [open, setOpen] = useState(() => new Set([firstOpen]));
  const empty = c.chapters.length === 0;
  const at = cp.at ? lectureAt(c, cp.at.key) : null;
  const t = teacherOf(c);

  return (
    <Shell role="student" active="browse" crumbs={[{ label: "Browse", href: "/mockups/browse" }, { label: c.name }]}>
      <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-8 lg:py-7">
        <div className="min-w-0 space-y-6">
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mk-chip mk-chip-pri">{c.code}</span>
              <span className="mk-chip">{c.dept} · Semester {c.semester}</span>
              <span className="mk-chip">{c.instance}</span>
            </div>
            <h1 className="mt-3 text-2xl font-semibold leading-tight sm:text-[32px]">{c.name}</h1>
            <p className="mt-2 max-w-2xl text-[15px] text-[--ink-2]">{c.desc}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[--ink-2]">
              <span className="flex items-center gap-2"><Avatar initials={initialsOf(t.name)} size={28} /><span className="font-medium text-[--ink]">{t.name}</span></span>
              {!empty && <span>{plural(c.chapters.length, "chapter")} · {plural(cp.total, "lecture")} · {fmtLong(totalSeconds(c))}</span>}
            </div>
          </header>

          {/* Phone: the action card comes right after the header */}
          <div className="lg:hidden"><ActionCard c={c} cp={cp} at={at} saved={saved} setSaved={setSaved} empty={empty} /></div>

          {empty ? <EmptyCourse c={c} /> : (
            <section aria-labelledby="content-h">
              <div className="mb-3 flex items-end justify-between">
                <h2 id="content-h" className="text-lg font-semibold">Course content</h2>
                <button type="button" className="mk-btn mk-btn-sm mk-btn-ghost" onClick={() => setOpen(open.size === c.chapters.length ? new Set() : new Set(c.chapters.map((_, i) => i + 1)))}>
                  {open.size === c.chapters.length ? "Collapse all" : "Expand all"}
                </button>
              </div>
              <div className="mk-card overflow-hidden">
                {c.chapters.map((ch, i) => (
                  <Chapter key={ch.name} c={c} ch={ch} ci={i + 1} p={p} open={open.has(i + 1)}
                    onToggle={() => { const n = new Set(open); n.has(i + 1) ? n.delete(i + 1) : n.add(i + 1); setOpen(n); }} />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24"><ActionCard c={c} cp={cp} at={at} saved={saved} setSaved={setSaved} empty={empty} /></div>
        </aside>
      </div>
    </Shell>
  );
}

function ActionCard({ c, cp, at, saved, setSaved, empty }) {
  const startKey = at ? at.key : "1.1";
  return (
    <div className="mk-card overflow-hidden">
      <div className="p-3 pb-0"><Thumb course={c} title={c.name} pct={cp.pct} /></div>
      <div className="p-4">
        {!empty && (
          <>
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-[--ink-2]">{cp.done} of {plural(cp.total, "lecture")} watched</span>
              <span className="font-semibold">{cp.pct}%</span>
            </div>
            <Bar pct={cp.pct} />
            <Link href={`/mockups/course_page/${c.id}?l=${startKey}`} className="mk-btn mk-btn-lg mk-btn-pri mt-4 w-full">
              <PlayArrowRounded />
              {at ? `Resume ${at.key} at ${fmt(cp.at.t)}` : "Start lecture 1.1"}
            </Link>
            {at && <p className="mt-2 truncate text-center text-xs text-[--ink-3]">{at.title}</p>}
          </>
        )}
        <button type="button" onClick={() => setSaved(!saved)} aria-pressed={saved} className={`mk-btn mk-btn-sec w-full ${empty ? "" : "mt-3"}`}>
          {saved ? <BookmarkAddedOutlined fontSize="small" /> : <BookmarkBorderRounded fontSize="small" />}
          {saved ? "Saved to your courses" : "Save to my courses"}
        </button>
        <p className="mt-2 text-center text-xs text-[--ink-3]">{saved ? "Click again to remove it from your home page." : "You can watch without saving. Saving keeps it on your home page."}</p>
      </div>
    </div>
  );
}
