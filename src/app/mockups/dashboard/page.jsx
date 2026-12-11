"use client";
import Link from "next/link";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { Shell, Thumb, Bar, SectionHead } from "../_lib/ui";
import { courseById, courseProgress, lectureAt, teacherOf, enrolledIds, newInDept, fmt, people, plural } from "../_lib/seed";

function ResumeHero() {
  const c = courseById(2);
  const p = courseProgress(c);
  const l = lectureAt(c, p.at.key);
  const next = lectureAt(c, "2.3");
  const pct = Math.round((p.at.t / l.dur) * 100);
  const href = `/mockups/course_page/${c.id}?l=${l.key}`;
  return (
    <section aria-label="Continue watching" className="mk-hero overflow-hidden rounded-2xl">
      <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-8 lg:p-7">
        <Link href={href} className="block" aria-label={`Resume ${l.title}`}>
          <Thumb course={c} label={`Lecture ${l.key}`} title={l.title} duration={`${fmt(p.at.t)} / ${fmt(l.dur)}`} pct={pct} playing className="ring-1 ring-white/15" />
        </Link>
        <div className="flex min-w-0 flex-col justify-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#c9d5e8]">Continue where you left off</p>
          <h2 className="mt-2 text-2xl font-semibold leading-tight sm:text-3xl">{l.title}</h2>
          <p className="mt-2 text-sm text-[#dbe4f2]">{c.code} · {c.name} · Lecture {l.key}</p>
          <div className="mt-4 flex items-center gap-3 text-sm text-[#dbe4f2]">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25"><span className="block h-full rounded-full bg-white" style={{ width: `${pct}%` }} /></span>
            <span className="shrink-0">{fmt(p.at.t)} of {fmt(l.dur)}</span>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={href} className="mk-btn mk-btn-lg mk-btn-onhero"><PlayArrowRounded />Resume at {fmt(p.at.t)}</Link>
            <Link href={`/mockups/course-overview/${c.id}`} className="mk-btn mk-btn-lg mk-btn-hero-ghost">Course page</Link>
          </div>
          <p className="mt-4 text-sm text-[#c9d5e8]">Up next: {next.key} {next.title}</p>
        </div>
      </div>
    </section>
  );
}

function CourseCard({ c }) {
  const p = courseProgress(c);
  const at = p.at ? lectureAt(c, p.at.key) : lectureAt(c, "1.1");
  const started = p.done > 0 || p.at;
  return (
    <article className="mk-card flex flex-col overflow-hidden">
      <Link href={`/mockups/course-overview/${c.id}`} className="block p-3 pb-0">
        <Thumb course={c} title={c.name} pct={p.pct} />
      </Link>
      <div className="flex flex-1 flex-col p-4 pt-3">
        <div className="flex items-center gap-2">
          <span className="mk-chip">{c.code}</span>
          {p.lastWatched && <span className="text-xs text-[--ink-3]">Watched {p.lastWatched.toLowerCase()}</span>}
        </div>
        <Link href={`/mockups/course-overview/${c.id}`} className="mt-2 font-semibold leading-snug hover:underline">{c.name}</Link>
        <p className="mt-0.5 text-sm text-[--ink-2]">{teacherOf(c).name}</p>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs text-[--ink-2]">
            <span>{p.done} of {plural(p.total, "lecture")}</span>
            <span className="font-medium">{p.pct}%</span>
          </div>
          <Bar pct={p.pct} />
        </div>
        <div className="mt-4 flex items-center gap-2 pt-1">
          <Link href={`/mockups/course_page/${c.id}?l=${at.key}`} className={`mk-btn flex-1 ${started ? "mk-btn-pri" : "mk-btn-sec"}`}>
            <PlayArrowRounded fontSize="small" />
            {started ? `Continue ${at.key}` : "Start course"}
          </Link>
        </div>
      </div>
    </article>
  );
}

function NewLecture({ item }) {
  const c = courseById(item.courseId);
  const l = lectureAt(c, item.key);
  return (
    <Link href={`/mockups/course_page/${c.id}?l=${l.key}`} className="group block w-[72vw] max-w-[280px] shrink-0 sm:w-auto sm:max-w-none">
      <Thumb course={c} label={l.key} title={l.title} duration={fmt(l.dur)} />
      <div className="mt-2.5 flex items-start gap-2">
        <span className="mk-chip mk-chip-new mt-0.5 shrink-0">New</span>
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-medium leading-snug group-hover:underline">{l.title}</p>
          <p className="mt-0.5 truncate text-xs text-[--ink-3]">{c.code} · {teacherOf(c).name} · {item.when}</p>
        </div>
      </div>
    </Link>
  );
}

export default function DashboardMockup() {
  const mine = enrolledIds.map(courseById);
  return (
    <Shell role="student" active="home">
      <div className="mx-auto max-w-[1200px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-semibold sm:text-[28px]">Good evening, {people.student.first}</h1>
            <p className="mt-1 text-sm text-[--ink-2]">This week: 1h 52m watched · 5 lectures finished</p>
          </div>
        </div>

        <ResumeHero />

        <section className="mt-8" aria-labelledby="your-courses">
          <SectionHead title={<span id="your-courses">Your courses</span>} action={<Link href="/mockups/browse" className="mk-btn mk-btn-sm mk-btn-ghost">Browse all<ArrowForwardRounded fontSize="small" /></Link>} />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {mine.map((c) => <CourseCard key={c.id} c={c} />)}
          </div>
        </section>

        <section className="mt-9" aria-labelledby="new-dept">
          <SectionHead title={<span id="new-dept">New in Computer Science</span>} sub="Lectures added this week to courses in your department" />
          <div className="mk-no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {newInDept.map((n) => <NewLecture key={`${n.courseId}-${n.key}`} item={n} />)}
          </div>
        </section>
      </div>
    </Shell>
  );
}
