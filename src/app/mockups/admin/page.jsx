"use client";
import { use, useMemo, useState } from "react";
import Link from "next/link";
import InboxOutlined from "@mui/icons-material/InboxOutlined";
import ReportGmailerrorredOutlined from "@mui/icons-material/ReportGmailerrorredOutlined";
import MemoryOutlined from "@mui/icons-material/MemoryOutlined";
import SearchOffRounded from "@mui/icons-material/SearchOffRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import AddRounded from "@mui/icons-material/AddRounded";
import { Shell } from "../_lib/ui";
import { KpiStrip, Heatmap, LineChart, Estimated } from "../_lib/charts";
import { PERIODS, KPIS, heatmap, dailyActive, SEMESTER, EXAM_WEEKS, TRACKING_FROM } from "../_lib/analytics";
import { courseRequests } from "../_lib/seed";
import { StudentsTab, ContentTab, ServerTab } from "./_tabs";
import { Card, Segmented } from "./_ui";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "students", label: "Students" },
  { key: "content", label: "Content" },
  { key: "server", label: "Server" },
];

function Attention() {
  const items = [
    { icon: InboxOutlined, text: `${courseRequests.length} course requests are waiting`, href: "#", tone: "pri" },
    { icon: ReportGmailerrorredOutlined, text: "3 lectures can't play", href: "/mockups/admin?tab=content", tone: "red" },
    { icon: MemoryOutlined, text: "Backend copy 2 is using 88% of its memory", href: "/mockups/admin?tab=server", tone: "warn" },
    { icon: SearchOffRounded, text: "41 searches for “compiler design” found nothing", href: "/mockups/admin?tab=content", tone: "pri" },
  ];
  const tone = { pri: "bg-[--pri-soft] text-[--pri-ink]", red: "bg-[--red-soft] text-[--red]", warn: "bg-[color-mix(in_oklab,var(--warn)_16%,transparent)] text-[--warn]" };
  return (
    <Card title="Needs attention">
      <ul className="-mx-2">
        {items.map((i) => (
          <li key={i.text}>
            <Link href={i.href} className="mk-row flex items-center gap-3 rounded-lg px-2 py-2.5">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone[i.tone]}`}><i.icon fontSize="small" /></span>
              <span className="flex-1 text-sm">{i.text}</span>
              <ChevronRightRounded fontSize="small" className="text-[--ink-3]" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Settings() {
  const [teachers, setTeachers] = useState(true);
  return (
    <Card title="Analytics settings" sub="Exam weeks shade the charts and drive the Exam weeks period.">
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Teachers see insights</p>
            <p className="mt-0.5 text-sm text-[--ink-3]">Each teacher sees numbers for their own courses only, never single students.</p>
          </div>
          <button type="button" role="switch" aria-checked={teachers} aria-label="Teachers see insights" onClick={() => setTeachers(!teachers)}
            className={`relative mt-1 h-6 w-10 shrink-0 rounded-full ${teachers ? "bg-[--pri]" : "bg-[--track]"}`}>
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${teachers ? "left-[18px]" : "left-0.5"}`} />
          </button>
        </div>
        <div>
          <p className="text-sm font-medium">Semester</p>
          <div className="mt-1 flex items-center justify-between rounded-xl border border-[--line] px-3 py-2 text-sm">
            <span>{SEMESTER.name}</span>
            <button type="button" className="mk-icon-btn h-8 w-8" aria-label="Edit semester"><EditOutlined fontSize="small" /></button>
          </div>
        </div>
        <div>
          <p className="text-sm font-medium">Exam weeks</p>
          <ul className="mt-1 space-y-1.5 text-sm">
            {EXAM_WEEKS.map((e) => (
              <li key={e.name} className="flex items-center justify-between rounded-xl border border-[--line] px-3 py-2">
                <span>{e.name}</span><span className="text-[--ink-3]">{fmtRange(e.from, e.to)}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="mk-btn mk-btn-sm mk-btn-ghost mt-1.5"><AddRounded fontSize="small" />Add exam weeks</button>
        </div>
      </div>
    </Card>
  );
}

const fmtDay = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtRange = (a, b) => `${fmtDay(a)} – ${fmtDay(b)}`;

function Overview({ period }) {
  const p = PERIODS.find((x) => x.key === period);
  const [weeks, setWeeks] = useState("all");
  const rows = useMemo(() => heatmap(weeks), [weeks]);
  const series = useMemo(() => dailyActive(p.days), [p.days]);
  const hasEstimated = series.some((d) => d.dashed);
  return (
    <div className="space-y-5">
      <KpiStrip items={KPIS[period]} vs={` vs previous ${p.key === "sem" ? "semester" : p.label.toLowerCase()}`} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card title="When students watch" sub="Minutes watched by hour and weekday"
          action={<Segmented label="Weeks" value={weeks} onChange={setWeeks} options={[{ key: "all", label: "All weeks" }, { key: "teach", label: "Teaching" }, { key: "exam", label: "Exam" }]} />}>
          <Heatmap rows={rows} />
        </Card>
        <Attention />
      </div>
      <Card title="Daily active students" sub={`Last ${p.days} days · shaded: exam weeks`} action={hasEstimated ? <Estimated /> : null}>
        <LineChart data={series} xLabel={(i) => series[i].label} />
        {hasEstimated && <p className="mt-2 text-xs text-[--ink-3]">Before {fmtDay(TRACKING_FROM)} EduTube didn&apos;t record visits, so those days are rebuilt from watch history and may undercount.</p>}
      </Card>
      <Settings />
    </div>
  );
}

export default function AdminMockup({ searchParams }) {
  const sp = use(searchParams);
  const tab = TABS.some((t) => t.key === sp?.tab) ? sp.tab : "overview";
  const [period, setPeriod] = useState("30d");
  const tabLabel = TABS.find((t) => t.key === tab).label;
  const active = tab === "overview" ? "home" : `a-${tab}`;
  const crumbs = [{ label: "Admin", href: "/mockups/admin" }, { label: "Analytics", href: "/mockups/admin" }, { label: sp?.student ? "One student" : tabLabel }];

  return (
    <Shell role="admin" active={active} crumbs={crumbs} searchQuery={sp?.q || ""} searchOpen={!!sp?.q}>
      <div className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold sm:text-[28px]">Analytics</h1>
            <p className="mt-1 text-sm text-[--ink-2]">How EduTube is used, and whether it&apos;s healthy.</p>
          </div>
          {tab !== "server" && !sp?.student && (
            <div className="flex min-w-0 max-w-full items-center gap-2">
              <Segmented label="Period" value={period} onChange={setPeriod} options={PERIODS} />
            </div>
          )}
        </div>
        {period === "custom" && tab !== "server" && <p className="mt-2 text-right text-sm text-[--ink-2]">12 Nov – 11 Dec 2026 · <button type="button" className="font-medium text-[--pri-ink] underline">Change dates</button></p>}

        <nav aria-label="Analytics sections" className="mk-no-scrollbar -mx-4 mt-5 flex gap-1 overflow-x-auto border-b border-[--line] px-4 sm:mx-0 sm:px-0">
          {TABS.map((t) => (
            <Link key={t.key} href={t.key === "overview" ? "/mockups/admin" : `/mockups/admin?tab=${t.key}`} scroll={false} aria-current={tab === t.key ? "page" : undefined}
              className={`-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium sm:px-4 ${tab === t.key ? "border-[--pri-ink] text-[--ink]" : "border-transparent text-[--ink-3] hover:text-[--ink]"}`}>{t.label}</Link>
          ))}
        </nav>

        <div className="mt-5">
          {tab === "overview" && <Overview period={period} />}
          {tab === "students" && <StudentsTab studentId={sp?.student} />}
          {tab === "content" && <ContentTab />}
          {tab === "server" && <ServerTab />}
        </div>
      </div>
    </Shell>
  );
}
