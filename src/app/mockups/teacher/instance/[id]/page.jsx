"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import AddRounded from "@mui/icons-material/AddRounded";
import PlaylistAddRounded from "@mui/icons-material/PlaylistAddRounded";
import DragIndicatorRounded from "@mui/icons-material/DragIndicatorRounded";
import MoreVertRounded from "@mui/icons-material/MoreVertRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import DriveFileMoveOutlined from "@mui/icons-material/DriveFileMoveOutlined";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import LinkRounded from "@mui/icons-material/LinkRounded";
import { Shell, Thumb } from "../../../_lib/ui";
import { KpiStrip, Bars, StatusChip } from "../../../_lib/charts";
import { instanceInsights, dayLabel, TODAY } from "../../../_lib/analytics";
import { courseById, lectureAt, fmt, fmtLong, totalSeconds, plural } from "../../../_lib/seed";

// Made-up results of reading a pasted YouTube link or playlist.
const PASTED = { title: "Loops: for and while", dur: 18 * 60 + 40, channel: "Thapar EduTube demo" };
const PLAYLIST = [
  { title: "Functions and scope", dur: 21 * 60 + 5 },
  { title: "Arrays and objects", dur: 24 * 60 + 30 },
  { title: "Debugging in the browser", dur: 16 * 60 + 12 },
  { title: "Your first small project", dur: 31 * 60 },
];
const isYouTube = (u) => /^(https?:\/\/)?(www\.)?(youtu\.be\/|youtube\.com\/(watch\?v=|playlist\?list=))\S+/.test(u.trim());

function RowMenu({ onClose }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div role="menu" className="mk-card absolute right-2 top-11 z-20 w-48 overflow-hidden py-1">
      {[[EditOutlined, "Edit details"], [DriveFileMoveOutlined, "Move to chapter…"], [LinkRounded, "Copy student link"]].map(([I, t]) => (
        <button key={t} type="button" role="menuitem" onClick={onClose} className="mk-row flex w-full items-center gap-3 px-3 py-2 text-left text-sm"><I fontSize="small" className="text-[--ink-3]" />{t}</button>
      ))}
      <hr className="my-1 border-[--line]" />
      <button type="button" role="menuitem" onClick={onClose} className="mk-row flex w-full items-center gap-3 px-3 py-2 text-left text-sm text-[--red]"><DeleteOutlineRounded fontSize="small" />Delete lecture</button>
    </div>
  );
}

function AddDialog({ mode, chapters, chapter, onClose, onAdd, prefill }) {
  const [url, setUrl] = useState(prefill ? (mode === "playlist" ? "https://www.youtube.com/playlist?list=demo-playlist" : "https://youtu.be/demo-video") : "");
  const [ch, setCh] = useState(chapter);
  const [title, setTitle] = useState(PASTED.title);
  const [picked, setPicked] = useState(PLAYLIST.map(() => true));
  const ok = isYouTube(url);
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const n = picked.filter(Boolean).length;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="add-h">
      <button type="button" className="mk-scrim absolute inset-0" aria-label="Close" onClick={onClose} />
      <form onSubmit={(e) => { e.preventDefault(); if (ok) onAdd(ch, mode === "playlist" ? PLAYLIST.filter((_, i) => picked[i]) : [{ title, dur: PASTED.dur }]); }}
        className="mk-card relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-b-none sm:rounded-b-[14px]">
        <div className="flex items-center justify-between border-b border-[--line] px-5 py-4">
          <h2 id="add-h" className="text-lg font-semibold">{mode === "playlist" ? "Import a YouTube playlist" : "Add a lecture"}</h2>
          <button type="button" className="mk-icon-btn" aria-label="Close" onClick={onClose}><CloseRounded /></button>
        </div>
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          <label className="block">
            <span className="text-sm font-medium">{mode === "playlist" ? "Playlist link" : "YouTube link"}</span>
            <input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} className="mk-input mt-1.5" placeholder={mode === "playlist" ? "https://www.youtube.com/playlist?list=…" : "https://youtu.be/…"} />
            {url && !ok && <span className="mt-1 block text-xs text-[--red]">That doesn&apos;t look like a YouTube {mode === "playlist" ? "playlist" : "video"} link.</span>}
            {!url && <span className="mt-1 block text-xs text-[--ink-3]">Paste it from the Share button on YouTube. Unlisted videos work too.</span>}
          </label>
          {ok && mode !== "playlist" && (
            <>
              <div className="flex gap-3 rounded-xl bg-[--surface-2] p-3">
                <span className="w-32 shrink-0"><Thumb course={courseById(1)} title={title} duration={fmt(PASTED.dur)} /></span>
                <span className="min-w-0 text-sm"><span className="block font-medium">{PASTED.title}</span><span className="block text-xs text-[--ink-3]">{PASTED.channel} · {fmt(PASTED.dur)}</span><StatusChip tone="ok">Can be embedded</StatusChip></span>
              </div>
              <label className="block"><span className="text-sm font-medium">Title students see</span><input value={title} onChange={(e) => setTitle(e.target.value)} className="mk-input mt-1.5" /></label>
              <label className="block"><span className="text-sm font-medium">Description <span className="font-normal text-[--ink-3]">(optional)</span></span><textarea rows={2} className="mk-input mt-1.5 h-auto py-2" placeholder="What this lecture covers" /></label>
            </>
          )}
          {ok && mode === "playlist" && (
            <fieldset>
              <legend className="text-sm font-medium">{plural(PLAYLIST.length, "video")} found. Pick the ones to add.</legend>
              <ul className="mt-2 divide-y divide-[--line] rounded-xl border border-[--line]">
                {PLAYLIST.map((v, i) => (
                  <li key={v.title}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm">
                      <input type="checkbox" checked={picked[i]} onChange={() => setPicked(picked.map((p, j) => (j === i ? !p : p)))} className="h-4 w-4 accent-[--pri]" />
                      <span className="flex-1">{v.title}</span><span className="tabular-nums text-[--ink-3]">{fmt(v.dur)}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          )}
          <label className="block">
            <span className="text-sm font-medium">Chapter</span>
            <select value={ch} onChange={(e) => setCh(Number(e.target.value))} className="mk-input mt-1.5">
              {chapters.map((c, i) => <option key={c.name} value={i}>{i + 1}. {c.name}</option>)}
              <option value={chapters.length}>+ New chapter</option>
            </select>
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-[--line] px-5 py-3">
          <button type="button" className="mk-btn mk-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="mk-btn mk-btn-pri" disabled={!ok || (mode === "playlist" && !n)} style={!ok ? { opacity: 0.5 } : undefined}>
            {mode === "playlist" ? `Add ${plural(n, "lecture")}` : "Add lecture"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ContentTab({ chapters, setDialog, broken, flash }) {
  const [menu, setMenu] = useState(null);
  return (
    <div className="space-y-4">
      {chapters.map((ch, ci) => (
        <section key={ch.name} className="mk-card overflow-hidden">
          <header className="flex flex-wrap items-center gap-3 border-b border-[--line] px-4 py-3 sm:px-5">
            <DragIndicatorRounded fontSize="small" className="cursor-grab text-[--ink-3]" aria-label="Drag to reorder chapter" />
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">{ci + 1}. {ch.name}</h2>
              <p className="text-xs text-[--ink-3]">{plural(ch.lectures.length, "lecture")} · {fmtLong(ch.lectures.reduce((n, l) => n + l.dur, 0))}</p>
            </div>
            <button type="button" className="mk-btn mk-btn-sm mk-btn-sec" onClick={() => setDialog({ mode: "video", chapter: ci })}><AddRounded fontSize="small" />Add lecture</button>
          </header>
          <ol>
            {ch.lectures.map((l, li) => {
              const key = `${ci + 1}.${li + 1}`;
              const bad = broken[key];
              return (
                <li key={key} className={`relative flex items-center gap-2 border-b border-[--line] px-2 py-2 last:border-b-0 sm:gap-3 sm:px-3 ${flash?.includes(l.title) ? "bg-[--ok-soft]" : ""}`}>
                  <DragIndicatorRounded fontSize="small" className="shrink-0 cursor-grab text-[--ink-3]" aria-label="Drag to reorder" />
                  <span className="hidden w-24 shrink-0 sm:block"><Thumb course={courseById(1)} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{key} {l.title}</span>
                    <span className="flex flex-wrap items-center gap-2 text-xs text-[--ink-3]">{fmt(l.dur)}{bad && <StatusChip tone="bad">{bad}</StatusChip>}{flash?.includes(l.title) && <StatusChip tone="ok">Just added</StatusChip>}</span>
                  </span>
                  <button type="button" className="mk-icon-btn" aria-label={`More for ${l.title}`} aria-haspopup="menu" aria-expanded={menu === key} onClick={() => setMenu(menu === key ? null : key)}><MoreVertRounded fontSize="small" /></button>
                  {menu === key && <RowMenu onClose={() => setMenu(null)} />}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      <button type="button" className="mk-btn mk-btn-ghost w-full border border-dashed border-[--line]"><AddRounded fontSize="small" />Add a chapter</button>
    </div>
  );
}

function InsightsTab({ c }) {
  const ins = instanceInsights;
  const max = Math.max(...ins.lectures.map((l) => l.views));
  const days = Array.from({ length: 30 }, (_, i) => ({ v: Math.round(120 + 90 * Math.sin(i / 3) ** 2 + (i % 7 === 5 ? -60 : 0) + i * 4), label: dayLabel(TODAY - (29 - i) * 864e5) }));
  return (
    <div className="space-y-5">
      <KpiStrip items={ins.kpis} vs=" vs previous 30 days" />
      <section className="mk-card p-4 sm:p-5">
        <h2 className="font-semibold">Lectures</h2>
        <p className="mt-0.5 text-sm text-[--ink-3]">Views and how much of each lecture students watch, last 30 days. Numbers only, never single students.</p>
        <ul className="mt-4 space-y-4">
          {ins.lectures.map((x) => {
            const l = lectureAt(c, x.key);
            return (
              <li key={x.key} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px_240px] sm:items-center sm:gap-6">
                <span className="truncate text-sm font-medium">{x.key} {l.title}</span>
                <span className="flex items-center gap-2 text-xs text-[--ink-2]"><span className="h-2 rounded-full bg-[--pri-ink]" style={{ width: `${(x.views / max) * 100}%`, maxWidth: 120 }} />{x.views} views</span>
                <span className="flex items-center gap-2 text-xs text-[--ink-2]">
                  <span className="h-2 w-[120px] overflow-hidden rounded-full bg-[--track]"><span className="block h-full rounded-full bg-[--pri-ink]" style={{ width: `${x.avgPct}%` }} /></span>
                  <span className="whitespace-nowrap">{x.avgPct}% watched</span>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 rounded-xl bg-[--surface-2] p-3 text-sm text-[--ink-2]">2.1 “If Statements and Loops” is watched least (41% on average). Students usually leave around {fmt(Math.round(lectureAt(c, "2.1").dur * 0.4))}.</p>
      </section>
      <section className="mk-card p-4 sm:p-5">
        <h2 className="font-semibold">Minutes watched per day</h2>
        <p className="mb-3 mt-0.5 text-sm text-[--ink-3]">All students in this batch, last 30 days</p>
        <Bars data={days} xLabel={(i) => days[i].label} unit=" min" />
      </section>
    </div>
  );
}

export default function TeacherInstanceMockup({ params, searchParams }) {
  use(params);
  const sp = use(searchParams);
  const c = courseById(1);
  const [chapters, setChapters] = useState(c.chapters);
  const [tab, setTab] = useState(sp?.tab === "insights" ? "insights" : "content");
  const [dialog, setDialog] = useState(sp?.add ? { mode: sp.add === "playlist" ? "playlist" : "video", chapter: 1, prefill: true } : null);
  const [flash, setFlash] = useState(null);
  const broken = { "1.2": "Embedding turned off on YouTube" };
  const lectures = chapters.reduce((n, ch) => n + ch.lectures.length, 0);
  const secs = totalSeconds({ chapters });

  const add = (ci, items) => {
    const next = chapters.map((ch, i) => (i === ci ? { ...ch, lectures: [...ch.lectures, ...items] } : ch));
    if (ci === chapters.length) next.push({ name: "New chapter", desc: "", lectures: items });
    setChapters(next);
    setFlash(items.map((x) => x.title));
    setDialog(null);
    setTab("content");
  };

  return (
    <Shell role="teacher" active="courses" crumbs={[{ label: "My courses", href: "/mockups/teacher/instance/1" }, { label: `${c.code} ${c.instance}` }]}>
      <div className="mx-auto max-w-[1100px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <div className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><span className="mk-chip mk-chip-pri">{c.code}</span><span className="mk-chip">{c.instance}</span><StatusChip tone="ok">Published</StatusChip></div>
            <h1 className="mt-2 text-2xl font-semibold sm:text-[28px]">{c.name}</h1>
            <p className="mt-1 text-sm text-[--ink-2]">{plural(chapters.length, "chapter")} · {plural(lectures, "lecture")} · {fmtLong(secs)} · 86 students watching</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Link href="/mockups/course-overview/1" className="mk-btn mk-btn-ghost hidden sm:inline-flex"><VisibilityOutlined fontSize="small" />View as student</Link>
            <button type="button" className="mk-btn mk-btn-sec flex-1 sm:flex-none" onClick={() => setDialog({ mode: "playlist", chapter: chapters.length - 1 })}><PlaylistAddRounded fontSize="small" />Import playlist</button>
            <button type="button" className="mk-btn mk-btn-pri flex-1 sm:flex-none" onClick={() => setDialog({ mode: "video", chapter: chapters.length - 1 })}><AddRounded fontSize="small" />Add lecture</button>
          </div>
        </div>

        <div role="tablist" className="mt-5 flex gap-1 border-b border-[--line]">
          {[["content", "Content"], ["insights", "Insights"]].map(([k, label]) => (
            <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium ${tab === k ? "border-[--pri-ink] text-[--ink]" : "border-transparent text-[--ink-3]"}`}>{label}</button>
          ))}
        </div>
        <div className="mt-5">
          {tab === "content" ? <ContentTab chapters={chapters} setDialog={setDialog} broken={broken} flash={flash} /> : <InsightsTab c={c} />}
        </div>
      </div>
      {dialog && <AddDialog key={`${dialog.mode}-${dialog.chapter}`} mode={dialog.mode} chapter={dialog.chapter} prefill={dialog.prefill} chapters={chapters} onClose={() => setDialog(null)} onAdd={add} />}
    </Shell>
  );
}
