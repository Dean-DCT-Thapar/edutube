"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import SearchRounded from "@mui/icons-material/SearchRounded";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import ShieldOutlined from "@mui/icons-material/ShieldOutlined";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import { Avatar, Thumb, Bar, initialsOf } from "../_lib/ui";
import { KpiStrip, Bars, LineChart, Meter, StatusChip, toneOf } from "../_lib/charts";
import {
  studentKpis, returning, devices, lookups, studentDays, studentTimeline,
  topCourses, topLectures, dropoff, noViews, cantPlay, noResults,
  backends, db, redis, serverHistory, errors,
} from "../_lib/analytics";
import { adminStudents, courseById, courseProgress, teacherOf, lectureAt, enrolledIds, fmt } from "../_lib/seed";
import { Card, Segmented } from "./_ui";

const nice = (n) => n.toLocaleString("en-IN");

/* ================================================================ Students */

function StudentSearch() {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return adminStudents.filter((s) => !t || `${s.name} ${s.email} ${s.roll}`.toLowerCase().includes(t));
  }, [q]);
  return (
    <Card title="Find a student" sub="Opening a student is written to the lookup log.">
      <label className="relative block">
        <span className="sr-only">Search students</span>
        <SearchRounded fontSize="small" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[--ink-3]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} className="mk-input pl-10" placeholder="Name, email or roll number" />
      </label>
      {/* Table from 640px, cards below */}
      <table className="mt-3 hidden w-full text-sm sm:table">
        <thead><tr className="text-left text-xs text-[--ink-3]"><th className="py-2 font-medium">Student</th><th className="font-medium">Roll no.</th><th className="font-medium">Last seen</th><th className="font-medium">Device</th><th /></tr></thead>
        <tbody>
          {list.slice(0, 6).map((s) => (
            <tr key={s.id} className="border-t border-[--line]">
              <td className="py-2.5"><Link href={`/mockups/admin?tab=students&student=${s.id}`} className="flex items-center gap-3 font-medium hover:underline"><Avatar initials={initialsOf(s.name)} size={30} tone="soft" />{s.name}</Link></td>
              <td className="text-[--ink-2]">{s.roll}</td>
              <td className="text-[--ink-2]">{s.lastSeen}</td>
              <td className="text-[--ink-2]">{s.device}</td>
              <td className="text-right"><Link href={`/mockups/admin?tab=students&student=${s.id}`} className="mk-btn mk-btn-sm mk-btn-ghost">Open</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-3 space-y-2 sm:hidden">
        {list.slice(0, 4).map((s) => (
          <li key={s.id}>
            <Link href={`/mockups/admin?tab=students&student=${s.id}`} className="flex items-center gap-3 rounded-xl border border-[--line] p-3">
              <Avatar initials={initialsOf(s.name)} size={36} tone="soft" />
              <span className="min-w-0 flex-1"><span className="block font-medium">{s.name}</span><span className="block text-xs text-[--ink-3]">{s.roll} · seen {s.lastSeen.toLowerCase()} · {s.device}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-4 text-sm text-[--ink-2]">No student matches “{q}”.</p>}
      {list.length > 6 && <p className="mt-2 text-xs text-[--ink-3]">Showing 6 of {list.length}. Type more to narrow it down.</p>}
    </Card>
  );
}

function Split() {
  return (
    <Card title="Returning vs new" sub="Active students this period">
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full">
        <span className="h-full bg-[--pri-ink]" style={{ width: `${returning.returning}%` }} />
        <span className="h-full bg-[color-mix(in_oklab,var(--pri-ink)_35%,var(--surface))]" style={{ width: `${returning.new}%` }} />
      </div>
      <div className="mt-3 flex justify-between text-sm">
        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-[--pri-ink]" />Returning <b className="font-semibold">{returning.returning}%</b></span>
        <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm bg-[color-mix(in_oklab,var(--pri-ink)_35%,var(--surface))]" />New <b className="font-semibold">{returning.new}%</b></span>
      </div>
    </Card>
  );
}

function Devices() {
  return (
    <Card title="Devices">
      <ul className="space-y-3">
        {devices.map((d) => (
          <li key={d.label} className="grid grid-cols-[64px_1fr_40px] items-center gap-3 text-sm">
            <span className="text-[--ink-2]">{d.label}</span>
            <Bar pct={d.pct} />
            <span className="text-right font-semibold tabular-nums">{d.pct}%</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Lookups() {
  return (
    <Card title="Recent lookups" sub="The last 50 times someone opened a student’s activity.">
      <ul className="divide-y divide-[--line] text-sm">
        {lookups.map((l) => (
          <li key={l.when} className="flex items-start gap-3 py-2.5">
            <ShieldOutlined fontSize="small" className="mt-0.5 text-[--ink-3]" />
            <span className="min-w-0 flex-1"><b className="font-medium">{l.student}</b> <span className="text-[--ink-2]">opened by {l.who}</span>{l.why && <span className="block text-xs text-[--ink-3]">“{l.why}”</span>}</span>
            <span className="shrink-0 text-xs text-[--ink-3]">{l.when}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="mk-btn mk-btn-sm mk-btn-ghost mt-2">Show all 50</button>
    </Card>
  );
}

function OneStudent({ id }) {
  const s = adminStudents.find((x) => String(x.id) === String(id)) || adminStudents[0];
  const days = useMemo(() => studentDays(s.id), [s.id]);
  const total = days.reduce((n, d) => n + d.v, 0);
  return (
    <div className="space-y-5">
      <Link href="/mockups/admin?tab=students" className="mk-btn mk-btn-sm mk-btn-ghost -ml-2"><ArrowBackRounded fontSize="small" />All students</Link>
      <div className="mk-card flex flex-wrap items-center gap-4 p-4 sm:p-5">
        <Avatar initials={initialsOf(s.name)} size={56} />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">{s.name}</h2>
          <p className="text-sm text-[--ink-2]">{s.roll} · {s.email}</p>
          <p className="mt-1 text-xs text-[--ink-3]">Joined {s.joined} · last seen {s.lastSeen.toLowerCase()} on a {s.device.toLowerCase()}</p>
        </div>
        <p className="flex w-full items-center gap-2 rounded-xl bg-[--surface-2] px-3 py-2 text-xs text-[--ink-2] sm:w-auto">
          <ShieldOutlined sx={{ fontSize: 16 }} />This lookup was added to the log.
        </p>
      </div>
      <KpiStrip vs=" vs previous 30 days" items={[
        { label: "Watch time (30 days)", value: `${Math.floor(total / 60)}h ${total % 60}m`, delta: 18 },
        { label: "Lectures finished", value: "6", delta: 50 },
        { label: "Courses saved", value: String(enrolledIds.length), delta: null, note: "1 saved this month" },
      ]} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card title="Minutes watched per day" sub="Last 30 days">
          <Bars height={240} data={days} xLabel={(i) => days[i].label} unit=" min" />
        </Card>
        <Card title="Recent activity">
          <ol className="relative space-y-3 border-l border-[--line] pl-4 text-sm">
            {studentTimeline.map((t) => (
              <li key={t.when}>
                <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-[--pri-ink]" />
                <p>{t.what}</p>
                <p className="text-xs text-[--ink-3]">{t.when}</p>
              </li>
            ))}
          </ol>
        </Card>
      </div>
      <Card title="Courses">
        <ul className="divide-y divide-[--line]">
          {enrolledIds.map((cid) => {
            const c = courseById(cid), p = courseProgress(c);
            return (
              <li key={cid} className="flex items-center gap-3 py-3">
                <span className="w-20 shrink-0"><Thumb course={c} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{c.code} {c.name}</span>
                  <span className="mt-1.5 flex items-center gap-3 text-xs text-[--ink-3]"><Bar pct={p.pct} className="max-w-[200px] flex-1" />{p.done} of {p.total}</span>
                </span>
                <span className="hidden text-xs text-[--ink-3] sm:block">{p.lastWatched || "Not started"}</span>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}

export function StudentsTab({ studentId }) {
  if (studentId) return <OneStudent id={studentId} />;
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <StudentSearch />
        <Lookups />
      </div>
      <KpiStrip items={studentKpis} vs=" vs previous 30 days" />
      <div className="grid gap-5 md:grid-cols-3">
        <Split />
        <Devices />
        <div className="mk-placeholder flex flex-col justify-center rounded-2xl p-5">
          <SchoolOutlined className="text-[--ink-3]" />
          <p className="mt-2 font-semibold">Branch and year</p>
          <p className="mt-0.5 text-sm text-[--ink-2]">Available after the student list is imported.</p>
        </div>
      </div>
    </div>
  );
}

/* ================================================================ Content */

function TopCourses() {
  const max = Math.max(...topCourses.map((t) => t.hours));
  return (
    <Card title="Top courses" sub="By watch time, last 30 days">
      <table className="hidden w-full text-sm sm:table">
        <thead><tr className="text-left text-xs text-[--ink-3]"><th className="pb-2 font-medium">Course</th><th className="pb-2 font-medium">Watch time</th><th className="pb-2 text-right font-medium">Students</th><th className="pb-2 pl-6 font-medium">Finished</th></tr></thead>
        <tbody>
          {topCourses.map((t) => {
            const c = courseById(t.id);
            return (
              <tr key={t.id} className="border-t border-[--line]">
                <td className="py-2.5 pr-3"><span className="flex items-center gap-3"><span className="w-16 shrink-0"><Thumb course={c} /></span><span className="min-w-0"><span className="block font-medium">{c.name}</span><span className="block text-xs text-[--ink-3]">{c.code} · {teacherOf(c).name}</span></span></span></td>
                <td className="w-[28%] pr-3"><span className="flex items-center gap-2"><span className="h-2 rounded-full bg-[--pri-ink]" style={{ width: `${(t.hours / max) * 100}%` }} /><span className="shrink-0 tabular-nums">{nice(t.hours)} h</span></span></td>
                <td className="text-right tabular-nums">{t.students}</td>
                <td className="pl-6 tabular-nums">{t.completion}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <ul className="space-y-3 sm:hidden">
        {topCourses.map((t) => {
          const c = courseById(t.id);
          return (
            <li key={t.id} className="flex items-center gap-3">
              <span className="w-16 shrink-0"><Thumb course={c} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{c.name}</span><span className="block text-xs text-[--ink-3]">{nice(t.hours)} h · {t.students} students · {t.completion}% finished</span></span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function TopLectures({ pick, setPick }) {
  return (
    <Card title="Top lectures" sub="Pick one to see where viewers leave">
      <ul className="-mx-2">
        {topLectures.map((t, i) => {
          const c = courseById(t.course), l = lectureAt(c, t.key);
          return (
            <li key={`${t.course}-${t.key}`}>
              <button type="button" onClick={() => setPick(i)} aria-pressed={pick === i} className={`mk-row flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left ${pick === i ? "is-current" : ""}`}>
                <span className="w-5 text-sm font-semibold text-[--ink-3]">{i + 1}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{l.title}</span><span className="block text-xs text-[--ink-3]">{c.code} {t.key} · {nice(t.views)} views</span></span>
                <span className="text-sm tabular-nums">{t.hours} h</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Issues({ title, sub, items, render }) {
  return (
    <Card title={title} sub={sub}>
      <ul className="divide-y divide-[--line] text-sm">{items.map(render)}</ul>
    </Card>
  );
}

export function ContentTab() {
  const [pick, setPick] = useState(0);
  const t = topLectures[pick];
  const c = courseById(t.course), l = lectureAt(c, t.key);
  const curve = dropoff.map((v, i) => ({ v: Math.max(20, Math.round(v - pick * 3 * (i / 10))), label: `${i * 10}% · ${fmt(Math.round((l.dur * i) / 10))}` }));
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <TopCourses />
        <TopLectures pick={pick} setPick={setPick} />
      </div>
      <Card title={`Where viewers leave: ${c.code} ${t.key} ${l.title}`} sub="Share of viewers still watching at each point of the lecture">
        <LineChart data={curve} area yMax={100} yFmt={(v) => `${v}%`} xLabel={(i) => curve[i].label} height={200} />
        <p className="mt-2 text-sm text-[--ink-2]">The biggest drop is between 40% and 50% (around {fmt(Math.round(l.dur * 0.45))}). A chapter break there may help.</p>
      </Card>
      <div className="grid gap-5 lg:grid-cols-3">
        <Issues title="Lectures that can't play" sub="Checked against YouTube every night" items={cantPlay}
          render={(i) => <li key={i.what} className="py-2.5"><p className="font-medium">{i.what}</p><p className="flex items-center gap-2 text-xs"><StatusChip tone="bad">{i.note}</StatusChip><span className="text-[--ink-3]">for {i.since}</span></p></li>} />
        <Issues title="Searches with no results" sub="Last 30 days, by how often" items={noResults}
          render={(i) => <li key={i.q} className="flex items-center justify-between py-2.5"><span>“{i.q}”</span><span className="tabular-nums text-[--ink-3]">{i.n}×</span></li>} />
        <Issues title="Courses with no views" sub="Last 30 days" items={noViews}
          render={(i) => <li key={i.what} className="py-2.5"><p className="font-medium">{i.what}</p><p className="text-xs text-[--ink-3]">{i.note}</p></li>} />
      </div>
    </div>
  );
}

/* ================================================================ Server */

function Stat({ label, value, tone }) {
  return (
    <div className="rounded-xl bg-[--surface-2] px-3 py-2">
      <p className="text-xs text-[--ink-3]">{label}</p>
      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-semibold tabular-nums"><span className="whitespace-nowrap">{value}</span>{tone && tone !== "ok" && <StatusChip tone={tone}>{tone === "bad" ? "High" : "Watch"}</StatusChip>}</p>
    </div>
  );
}

function Backend({ b }) {
  const memPct = Math.round((b.mem / b.memLimit) * 100);
  return (
    <Card title={b.name} sub={`${b.version} · up ${b.uptime}`} action={b.up ? <StatusChip tone="ok">Up</StatusChip> : <StatusChip tone="bad">Down</StatusChip>}>
      <div className="space-y-3">
        <Meter label="CPU" value={`${b.cpu}%`} pct={b.cpu} />
        <Meter label="Memory" value={`${b.mem} of ${b.memLimit} MB`} pct={memPct} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Requests / min" value={nice(b.rpm)} />
        <Stat label="5xx / min" value={b.e5xx} tone={b.e5xx > 1 ? "warn" : "ok"} />
        <Stat label="p95" value={`${b.p95} ms`} tone={b.p95 > 400 ? "warn" : "ok"} />
        <Stat label="Event-loop delay" value={`${b.loop} ms`} tone={toneOf(b.loop)} />
      </div>
    </Card>
  );
}

export function ServerTab() {
  const [range, setRange] = useState("24h");
  const hist = useMemo(() => serverHistory(range), [range]);
  const lab = (i) => {
    const n = hist.length;
    if (range === "1h") return `${n - 1 - i} min ago`;
    if (range === "24h") return i === n - 1 ? "Now" : `${Math.round(((n - 1 - i) * 24) / n)} h ago`;
    return i === n - 1 ? "Today" : `${Math.round(((n - 1 - i) * (range === "7d" ? 7 : 14)) / n)} d ago`;
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-[--ink-2]"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[--ok] opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[--ok]" /></span>Live · updated 18:42:10</p>
        <button type="button" className="mk-btn mk-btn-sm mk-btn-sec"><RefreshRounded fontSize="small" />Refresh</button>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">{backends.map((b) => <Backend key={b.name} b={b} />)}</div>
      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Database" action={<StatusChip tone="ok">Up</StatusChip>}>
          <Meter label="Connections" value={`${db.conns} of ${db.connLimit}`} pct={Math.round((db.conns / db.connLimit) * 100)} />
          <div className="mt-4 grid grid-cols-3 gap-2"><Stat label="Query p95" value={`${db.p95} ms`} /><Stat label="Size" value={db.size} /><Stat label="Slow (1h)" value={db.slow} /></div>
        </Card>
        <Card title="Redis cache" action={<StatusChip tone="ok">Up</StatusChip>}>
          <Meter label="Memory" value={`${redis.mem} of ${redis.memLimit} MB`} pct={Math.round((redis.mem / redis.memLimit) * 100)} />
          <div className="mt-4 grid grid-cols-3 gap-2"><Stat label="Hit rate" value={`${redis.hit}%`} /><Stat label="Keys" value={redis.keys} /><Stat label="Evictions" value="0" /></div>
        </Card>
      </div>
      <Card title="Load history" sub="Both backend copies together"
        action={<Segmented label="Range" value={range} onChange={setRange} options={["1h", "24h", "7d", "14d"].map((k) => ({ key: k, label: k }))} />}>
        <div className="grid gap-6 lg:grid-cols-2">
          <div><p className="mb-1 text-sm font-medium text-[--ink-2]">Requests per minute</p><LineChart data={hist.map((h) => ({ v: h.rpm }))} xLabel={lab} height={180} /></div>
          <div><p className="mb-1 text-sm font-medium text-[--ink-2]">p95 response time (ms)</p><LineChart data={hist.map((h) => ({ v: h.p95 }))} xLabel={lab} height={180} /></div>
        </div>
      </Card>
      <Card title="Recent errors" sub="Copy a request id to find it in the logs">
        <table className="hidden w-full text-sm sm:table">
          <thead><tr className="text-left text-xs text-[--ink-3]"><th className="pb-2 font-medium">Time</th><th className="pb-2 font-medium">Status</th><th className="pb-2 font-medium">Request</th><th className="pb-2 font-medium">Error</th><th className="pb-2 font-medium">Request id</th></tr></thead>
          <tbody>
            {errors.map((e) => (
              <tr key={e.req} className="border-t border-[--line] align-top">
                <td className="py-2.5 pr-3 tabular-nums text-[--ink-2]">{e.when}</td>
                <td className="pr-3 pt-2"><StatusChip tone={e.status === 500 ? "bad" : "warn"}>{e.status}</StatusChip></td>
                <td className="py-2.5 pr-3 font-mono text-xs">{e.route}</td>
                <td className="py-2.5 pr-3">{e.msg}</td>
                <td className="py-2 pr-1"><button type="button" className="flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-xs hover:bg-[--surface-2]" title="Copy request id">{e.req}<ContentCopyRounded sx={{ fontSize: 14 }} className="text-[--ink-3]" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="space-y-2 sm:hidden">
          {errors.map((e) => (
            <li key={e.req} className="rounded-xl border border-[--line] p-3 text-sm">
              <div className="flex items-center justify-between"><StatusChip tone={e.status === 500 ? "bad" : "warn"}>{e.status}</StatusChip><span className="text-xs tabular-nums text-[--ink-3]">{e.when}</span></div>
              <p className="mt-2 break-all font-mono text-xs">{e.route}</p>
              <p className="mt-1">{e.msg}</p>
              <button type="button" className="mt-1 flex items-center gap-1.5 font-mono text-xs text-[--ink-2]">{e.req}<ContentCopyRounded sx={{ fontSize: 14 }} /></button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

