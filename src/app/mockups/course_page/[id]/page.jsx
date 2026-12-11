"use client";
import { use, useState } from "react";
import Link from "next/link";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import SkipNextRounded from "@mui/icons-material/SkipNextRounded";
import SkipPreviousRounded from "@mui/icons-material/SkipPreviousRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import ClosedCaptionOffOutlined from "@mui/icons-material/ClosedCaptionOffOutlined";
import FullscreenRounded from "@mui/icons-material/FullscreenRounded";
import VolumeUpRounded from "@mui/icons-material/VolumeUpRounded";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import { Shell, Thumb, Bar, Avatar, StatusIcon, lectureState, initialsOf } from "../../_lib/ui";
import { courseById, courseProgress, lectureAt, flatLectures, teacherOf, progress, notes as seedNotes, fmt, plural } from "../../_lib/seed";

function VideoFrame({ c, l, t }) {
  const pct = Math.round((t / l.dur) * 100);
  return (
    <div className="relative overflow-hidden bg-black sm:rounded-2xl">
      <Thumb course={c} label={`Lecture ${l.key}`} big className="rounded-none" />
      <button type="button" className="absolute inset-0 flex items-center justify-center" aria-label="Play">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/50 text-white sm:h-20 sm:w-20"><PlayArrowRounded sx={{ fontSize: 44 }} /></span>
      </button>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-8 text-white sm:px-4">
        <div className="relative h-1 rounded-full bg-white/30">
          <span className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${pct}%` }} />
          {seedNotes.map((n) => <span key={n.t} className="absolute -top-1 h-3 w-1 rounded-full bg-[#f6c453]" style={{ left: `${(n.t / l.dur) * 100}%` }} title={`Note at ${fmt(n.t)}`} />)}
        </div>
        <div className="mt-2 flex items-center gap-3 text-xs sm:text-sm">
          <PlayArrowRounded fontSize="small" />
          <VolumeUpRounded fontSize="small" className="hidden sm:block" />
          <span className="tabular-nums">{fmt(t)} / {fmt(l.dur)}</span>
          <span className="ml-auto rounded bg-white/15 px-1.5 py-0.5 text-[11px] font-medium">1.25×</span>
          <ClosedCaptionOffOutlined fontSize="small" />
          <FullscreenRounded fontSize="small" />
        </div>
      </div>
    </div>
  );
}

function LectureRail({ c, p, current, watched }) {
  const cp = courseProgress(c);
  const done = cp.done + (watched && !p?.done.includes(current) ? 1 : 0);
  const pct = Math.round((done / cp.total) * 100);
  return (
    <div className="mk-card overflow-hidden">
      <div className="border-b border-[--line] p-4">
        <Link href={`/mockups/course-overview/${c.id}`} className="font-semibold hover:underline">{c.name}</Link>
        <div className="mt-2 flex items-center gap-3 text-xs text-[--ink-2]">
          <Bar pct={pct} className="flex-1" />
          <span className="shrink-0">{done} of {cp.total} watched</span>
        </div>
      </div>
      <div className="max-h-none overflow-y-auto lg:max-h-[calc(100vh-14rem)]">
        {c.chapters.map((ch, ci) => (
          <div key={ch.name}>
            <p className="bg-[--surface-2] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[--ink-2]">{ci + 1}. {ch.name}</p>
            <ol>
              {ch.lectures.map((l, li) => {
                const key = `${ci + 1}.${li + 1}`;
                const isCur = key === current;
                const state = isCur && watched ? "done" : isCur ? "current" : lectureState(p, key);
                return (
                  <li key={key}>
                    <Link href={`/mockups/course_page/${c.id}?l=${key}`} aria-current={isCur ? "true" : undefined}
                      className={`mk-row flex items-center gap-3 px-4 py-2.5 ${isCur ? "is-current" : ""}`}>
                      <StatusIcon state={state} size={20} />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm ${isCur ? "font-semibold text-[--pri-ink]" : state === "done" ? "text-[--ink-2]" : "font-medium"}`}>{key} {l.title}</span>
                        {isCur && <span className="block text-xs text-[--ink-3]">Now playing</span>}
                      </span>
                      <span className="text-xs tabular-nums text-[--ink-3]">{fmt(l.dur)}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
}

function Notes({ t }) {
  const [list, setList] = useState(seedNotes);
  const [text, setText] = useState("");
  return (
    <div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { setList([...list, { t, text }].sort((a, b) => a.t - b.t)); setText(""); } }}>
        <label className="sr-only" htmlFor="mk-note">Add a note</label>
        <input id="mk-note" value={text} onChange={(e) => setText(e.target.value)} className="mk-input" placeholder={`Add a note at ${fmt(t)}`} />
        <button type="submit" className="mk-btn mk-btn-sec h-11">Save</button>
      </form>
      <ul className="mt-3 space-y-2">
        {list.map((n) => (
          <li key={`${n.t}-${n.text}`} className="flex gap-3 rounded-xl bg-[--surface-2] p-3">
            <button type="button" className="mk-chip mk-chip-pri h-6 shrink-0 tabular-nums" title="Jump to this moment">{fmt(n.t)}</button>
            <p className="text-sm text-[--ink]">{n.text}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-[--ink-3]">Notes are private to you. Yellow marks on the timeline show where they are.</p>
    </div>
  );
}

export default function PlayerMockup({ params, searchParams }) {
  const { id } = use(params);
  const sp = use(searchParams);
  const c = courseById(id) || courseById(2);
  const p = progress[c.id];
  const all = flatLectures(c);
  const asked = sp?.l || p?.at?.key || "1.1";
  const found = lectureAt(c, asked);
  const l = found || all[0];
  const idx = all.findIndex((x) => x.key === l?.key);
  const prev = all[idx - 1], next = all[idx + 1];
  const t = p?.at?.key === l?.key ? p.at.t : 0;
  const [watched, setWatched] = useState(p?.done.includes(l?.key) || false);
  const [autoplay, setAutoplay] = useState(true);
  const [tab, setTab] = useState("notes");
  const teacher = teacherOf(c);

  if (!l) {
    return (
      <Shell role="student" active="browse" compact>
        <div className="mx-auto max-w-lg px-4 py-16 text-center">
          <h1 className="text-xl font-semibold">This course has no lectures yet</h1>
          <Link href={`/mockups/course-overview/${c.id}`} className="mk-btn mk-btn-pri mt-4">Back to the course</Link>
        </div>
      </Shell>
    );
  }

  const actions = (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => setWatched(!watched)} aria-pressed={watched}
        className={`mk-btn ${watched ? "mk-btn-sec text-[--ok]" : "mk-btn-sec"}`}>
        <CheckRounded fontSize="small" />{watched ? "Watched" : "Mark as watched"}
      </button>
      <span className="flex-1" />
      {prev && <Link href={`/mockups/course_page/${c.id}?l=${prev.key}`} className="mk-btn mk-btn-ghost" aria-label={`Previous: ${prev.title}`}><SkipPreviousRounded fontSize="small" /><span className="hidden sm:inline">Previous</span></Link>}
      {next && <Link href={`/mockups/course_page/${c.id}?l=${next.key}`} className="mk-btn mk-btn-pri"><span>Next: {next.key}</span><SkipNextRounded fontSize="small" /></Link>}
    </div>
  );

  return (
    <Shell role="student" active="browse" compact hideTabs crumbs={[{ label: c.name, href: `/mockups/course-overview/${c.id}` }, { label: `${l.key} ${l.title}` }]}>
      <div className="mx-auto grid max-w-[1400px] gap-6 pb-24 sm:px-6 sm:pt-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8 lg:pb-8 lg:pt-6">
        <div className="min-w-0">
          {!found && (
            <p className="mx-4 mb-3 mt-3 flex items-start gap-2 rounded-xl bg-[--pri-soft] p-3 text-sm text-[--pri-ink] sm:mx-0 sm:mt-0">
              <InfoOutlined fontSize="small" />Lecture {asked} isn&apos;t in this course any more, so this is {l.key}. Pick another from the list.
            </p>
          )}
          <div className="sticky top-16 z-20 sm:static"><VideoFrame c={c} l={l} t={t} /></div>
          <div className="px-4 sm:px-0">
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="mk-chip mk-chip-pri">{c.code}</span>
              <span className="text-[--ink-3]">Chapter {l.ci}: {l.chapter.name} · Lecture {l.key}</span>
            </div>
            <h1 className="mt-2 text-xl font-semibold leading-snug sm:text-2xl">{l.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-2 text-sm"><Avatar initials={initialsOf(teacher.name)} size={30} /><span className="font-medium">{teacher.name}</span></span>
              <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-[--ink-2]">
                <span>Autoplay next</span>
                <button type="button" role="switch" aria-checked={autoplay} onClick={() => setAutoplay(!autoplay)}
                  className={`relative h-6 w-10 rounded-full transition-colors ${autoplay ? "bg-[--pri]" : "bg-[--track]"}`}>
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${autoplay ? "left-[18px]" : "left-0.5"}`} />
                </button>
              </label>
            </div>
            <div className="mt-4 hidden lg:block">{actions}</div>

            <div className="mt-6 lg:hidden"><LectureRail c={c} p={p} current={l.key} watched={watched} /></div>

            <div className="mt-6">
              <div role="tablist" className="flex gap-1 border-b border-[--line]">
                {[["notes", `Notes (${seedNotes.length})`], ["about", "About"]].map(([k, label]) => (
                  <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}
                    className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium ${tab === k ? "border-[--pri-ink] text-[--ink]" : "border-transparent text-[--ink-3]"}`}>{label}</button>
                ))}
              </div>
              <div className="pt-4">
                {tab === "notes" ? <Notes t={t} /> : <p className="text-sm text-[--ink-2]">{l.desc || "Worked examples on a student-course schema, with the queries shown on screen."}</p>}
              </div>
            </div>
          </div>
        </div>
        <aside className="hidden lg:block"><div className="sticky top-24"><LectureRail c={c} p={p} current={l.key} watched={watched} /></div></aside>
      </div>
      {/* Phone: Previous/Next always in reach */}
      <div className="sticky bottom-0 z-30 border-t border-[--line] bg-[--surface] p-3 lg:hidden">{actions}</div>
    </Shell>
  );
}
