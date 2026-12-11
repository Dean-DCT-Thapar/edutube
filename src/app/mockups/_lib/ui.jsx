"use client";
// Shared shell and building blocks for the /mockups pages: one look for students,
// teachers and admins. Mockup only; nothing here talks to the API.
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import HomeRounded from "@mui/icons-material/HomeRounded";
import ExploreOutlined from "@mui/icons-material/ExploreOutlined";
import HistoryRounded from "@mui/icons-material/HistoryRounded";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import PeopleAltOutlined from "@mui/icons-material/PeopleAltOutlined";
import LibraryBooksOutlined from "@mui/icons-material/LibraryBooksOutlined";
import InboxOutlined from "@mui/icons-material/InboxOutlined";
import KeyOutlined from "@mui/icons-material/KeyOutlined";
import MonitorHeartOutlined from "@mui/icons-material/MonitorHeartOutlined";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import DashboardOutlined from "@mui/icons-material/DashboardOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import SearchRounded from "@mui/icons-material/SearchRounded";
import MenuRounded from "@mui/icons-material/MenuRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import OndemandVideoOutlined from "@mui/icons-material/OndemandVideoOutlined";
import InsightsOutlined from "@mui/icons-material/InsightsOutlined";
import BarChartRounded from "@mui/icons-material/BarChartRounded";
import KeyboardDoubleArrowLeftRounded from "@mui/icons-material/KeyboardDoubleArrowLeftRounded";
import KeyboardDoubleArrowRightRounded from "@mui/icons-material/KeyboardDoubleArrowRightRounded";
import { courses, people, teachers, adminStudents, flatLectures, courseRequests, teacherOf, fmt, plural } from "./seed";

/* ---------------------------------------------------------------- theme */

const ThemeCtx = createContext({ theme: null, toggle: () => {} });
export const useTheme = () => useContext(ThemeCtx);

// Light by default; dark follows the system (so `shot --dark` works) unless
// ?theme=light|dark or the toggle picked one. The CSS does the system part, so
// there is no flash before hydration.
export function ThemeRoot({ children }) {
  const [theme, setTheme] = useState(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("theme");
    const saved = window.localStorage.getItem("mk-theme");
    const t = q === "light" || q === "dark" ? q : saved === "light" || saved === "dark" ? saved : null;
    if (t) setTheme(t);
  }, []);
  const toggle = useCallback(() => {
    const now = theme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = now === "dark" ? "light" : "dark";
    window.localStorage.setItem("mk-theme", next);
    setTheme(next);
  }, [theme]);
  return (
    <ThemeCtx.Provider value={{ theme, toggle }}>
      <div className="mk" data-theme={theme || undefined}>{children}</div>
    </ThemeCtx.Provider>
  );
}

export function ThemeButton() {
  const { toggle } = useTheme();
  return (
    <button type="button" onClick={toggle} className="mk-icon-btn" aria-label="Switch light or dark mode" title="Light / dark">
      <span className="mk-logo-light"><DarkModeOutlined fontSize="small" /></span>
      <span className="mk-logo-dark"><LightModeOutlined fontSize="small" /></span>
    </button>
  );
}

/* ---------------------------------------------------------------- brand */

// The EduTube wordmark, unchanged; a white-text copy is used on dark surfaces.
export function Logo({ onDark = false, className = "h-8" }) {
  if (onDark) return <img src="/mockups/edutube-logo-on-dark.svg" alt="Thapar EduTube" className={`${className} w-auto`} />;
  return (
    <>
      <img src="/main-site-logo.svg" alt="Thapar EduTube" className={`mk-logo-light ${className} w-auto`} />
      <img src="/mockups/edutube-logo-on-dark.svg" alt="Thapar EduTube" className={`mk-logo-dark ${className} w-auto`} />
    </>
  );
}

export function Avatar({ initials, size = 36, tone = "pri" }) {
  const style = { width: size, height: size, fontSize: size * 0.38 };
  const cls = tone === "pri" ? "bg-[--pri-soft] text-[--pri-ink]" : "bg-[--surface-2] text-[--ink-2]";
  return <span style={style} className={`${cls} inline-flex shrink-0 items-center justify-center rounded-full font-semibold`}>{initials}</span>;
}

/* ---------------------------------------------------------------- thumbnails */

const HUES = {
  navy: ["#102c57", "#24508f"],
  teal: ["#0f3a4a", "#1d6a78"],
  indigo: ["#1e2a5e", "#3b4fa0"],
  plum: ["#3a1f4f", "#6a3f86"],
  green: ["#12392c", "#246b4f"],
  maroon: ["#4a1620", "#7d2a36"],
};

// Stand-in for the YouTube thumbnail the real page would show (free from the video id).
// The vertical bars echo the logo's mark.
export function Thumb({ course, label, title, duration, pct, className = "", big = false, playing = false }) {
  const [a, b] = HUES[course.hue] || HUES.navy;
  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-[10px] ${className}`} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
      <div aria-hidden className="absolute inset-y-0 right-[6%] flex items-center gap-[3px] opacity-25">
        {[38, 62, 48, 80, 56, 70, 42].map((h, i) => <span key={i} className="w-[3px] rounded-full bg-white" style={{ height: `${h}%` }} />)}
      </div>
      <div className={`absolute inset-0 flex flex-col justify-between ${big ? "p-5 sm:p-8" : "p-2.5 sm:p-3"}`}>
        <span className={`self-start rounded bg-black/30 px-1.5 py-0.5 font-medium text-white ${big ? "text-xs sm:text-sm" : "text-[10px]"}`}>{course.code}{label ? ` · ${label}` : ""}</span>
        {title && <span className={`max-w-[78%] font-semibold leading-snug text-white ${big ? "text-lg sm:text-3xl" : "line-clamp-2 text-[11px] sm:text-xs"}`}>{title}</span>}
      </div>
      {playing && (
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 text-white"><PlayArrowRounded /></span>
        </span>
      )}
      {duration != null && <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white sm:text-[11px]">{duration}</span>}
      {pct != null && pct > 0 && (
        <span className="absolute inset-x-0 bottom-0 h-1 bg-white/30"><span className="block h-full bg-white" style={{ width: `${pct}%` }} /></span>
      )}
    </div>
  );
}

export function Bar({ pct, className = "" }) {
  return <div className={`mk-bar ${className}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${pct}%` }} /></div>;
}

/* ---------------------------------------------------------------- navigation */

const NAV = {
  student: [
    { key: "home", label: "Home", href: "/mockups/dashboard", icon: HomeRounded, tab: true },
    { key: "browse", label: "Browse", href: "/mockups/browse", icon: ExploreOutlined, tab: true },
    { key: "history", label: "Watch history", short: "History", href: null, icon: HistoryRounded, tab: true },
    { key: "teachers", label: "Teachers", href: null, icon: SchoolOutlined },
    { key: "profile", label: "Profile", short: "You", href: null, icon: PersonOutlineRounded, tab: true },
  ],
  teacher: [
    { key: "home", label: "Home", href: null, icon: HomeRounded, tab: true },
    { key: "courses", label: "My courses", short: "Courses", href: "/mockups/teacher/instance/1", icon: LibraryBooksOutlined, tab: true },
    { key: "requests", label: "Course requests", short: "Requests", href: null, icon: InboxOutlined, tab: true },
    { key: "student-view", label: "View as student", href: "/mockups/dashboard", icon: OndemandVideoOutlined, section: "Switch" },
    { key: "profile", label: "Profile", short: "You", href: null, icon: PersonOutlineRounded, tab: true },
  ],
  admin: [
    { key: "home", label: "Overview", href: "/mockups/admin", icon: DashboardOutlined, tab: true },
    { key: "users", label: "Users", href: null, icon: PeopleAltOutlined, tab: true },
    { key: "courses", label: "Courses", href: null, icon: LibraryBooksOutlined, tab: true },
    { key: "requests", label: "Course requests", short: "Requests", href: null, icon: InboxOutlined, count: courseRequests.length, tab: true },
    { key: "a-students", label: "Student activity", href: "/mockups/admin?tab=students", icon: InsightsOutlined, section: "Analytics" },
    { key: "a-content", label: "Content", href: "/mockups/admin?tab=content", icon: BarChartRounded, section: "Analytics" },
    { key: "a-server", label: "Server health", href: "/mockups/admin?tab=server", icon: MonitorHeartOutlined, section: "Analytics" },
    { key: "keys", label: "CLI API keys", href: null, icon: KeyOutlined, section: "System" },
    { key: "settings", label: "Settings", href: null, icon: SettingsOutlined, section: "System" },
  ],
};

function NavLink({ item, active, compact, onDark = true }) {
  const Icon = item.icon;
  const isActive = item.key === active;
  const body = (
    <>
      <Icon fontSize="small" />
      {!compact && <span className="flex-1 truncate">{item.label}</span>}
      {!compact && item.count ? <span className="rounded-full bg-white/15 px-2 text-xs font-semibold text-white">{item.count}</span> : null}
    </>
  );
  const cls = `flex items-center gap-3 rounded-[10px] ${compact ? "h-12 justify-center" : "h-10 px-3"} text-sm font-medium ${isActive ? "is-active" : ""}`;
  if (!item.href) return <span className={`${cls} cursor-default opacity-90`} title="Not part of this mockup">{body}</span>;
  return <Link href={item.href} className={cls} aria-current={isActive ? "page" : undefined} title={compact ? item.label : undefined}>{body}</Link>;
}

function Sidebar({ role, active, compact, onToggle }) {
  const items = NAV[role];
  const user = people[role];
  const sections = [...new Set(items.map((i) => i.section || ""))];
  return (
    <aside className={`mk-rail hidden shrink-0 self-stretch lg:block ${compact ? "w-[76px]" : "w-60"}`}>
     <div className={`sticky top-0 flex h-screen flex-col ${compact ? "px-2" : "px-3"}`}>
      <div className={`flex h-16 items-center ${compact ? "justify-center" : "px-2"}`}>
        {compact ? <Link href="/mockups" className="font-semibold text-white" aria-label="Mockups index"><MarkIcon /></Link> : <Link href="/mockups" aria-label="Mockups index"><Logo onDark className="h-8" /></Link>}
      </div>
      <nav className="mt-2 flex flex-1 flex-col gap-1" aria-label="Main">
        {sections.map((s) => (
          <div key={s || "main"} className="flex flex-col gap-1">
            {s && !compact && <p className="mt-4 px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider opacity-80">{s}</p>}
            {s && compact && <hr className="mk-rail-sep mx-3 my-2" />}
            {items.filter((i) => (i.section || "") === s).map((i) => <NavLink key={i.key} item={i} active={active} compact={compact} />)}
          </div>
        ))}
      </nav>
      {onToggle && (
        <button type="button" onClick={onToggle} className={`mb-2 flex h-10 items-center gap-3 rounded-[10px] text-sm font-medium hover:bg-white/10 ${compact ? "justify-center" : "px-3"}`}
          aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} title={compact ? "Expand sidebar" : "Collapse sidebar"}>
          {compact ? <KeyboardDoubleArrowRightRounded fontSize="small" /> : <><KeyboardDoubleArrowLeftRounded fontSize="small" /><span>Collapse</span></>}
        </button>
      )}
      {!compact && (
        <div className="mk-rail-sep mb-3 flex items-center gap-3 border-t px-2 pt-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xs font-semibold text-white">{user.initials}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="text-xs">{user.role}</p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg" title="Sign out (not in mockup)"><LogoutRounded fontSize="small" /></span>
        </div>
      )}
     </div>
    </aside>
  );
}

// The logo's play mark alone, for the collapsed rail.
function MarkIcon() {
  return (
    <svg width="36" height="28" viewBox="0 0 36 28" aria-hidden>
      {[0, 4, 8, 12].map((x, i) => <rect key={x} x={x} y={[10, 6, 2, 0][i]} width="2" height={28 - [10, 6, 2, 0][i]} rx="1" fill="#f0716b" />)}
      <path d="M17 4 L33 14 L17 24 Z" fill="#ffffff" />
    </svg>
  );
}

function BottomTabs({ role, active }) {
  const items = NAV[role].filter((i) => i.tab).slice(0, 4);
  return (
    <nav className="mk-tabbar sticky bottom-0 z-30 grid grid-cols-4 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Main">
      {items.map((i) => {
        const Icon = i.icon;
        const cls = `relative flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${i.key === active ? "is-active" : ""}`;
        const body = (<><Icon fontSize="small" /><span>{i.short || i.label}</span>{i.count ? <span className="absolute right-[24%] top-2 rounded-full bg-[--red] px-1.5 text-[10px] font-semibold text-white">{i.count}</span> : null}</>);
        return i.href ? <Link key={i.key} href={i.href} className={cls} aria-current={i.key === active ? "page" : undefined}>{body}</Link> : <span key={i.key} className={cls} title="Not part of this mockup">{body}</span>;
      })}
    </nav>
  );
}

function Drawer({ role, active, onClose }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" className="mk-scrim absolute inset-0" aria-label="Close menu" onClick={onClose} />
      <div className="mk-rail absolute inset-y-0 left-0 flex w-72 flex-col px-3">
        <div className="flex h-16 items-center justify-between px-2">
          <Logo onDark className="h-8" />
          <button type="button" className="flex h-10 w-10 items-center justify-center rounded-lg text-white" aria-label="Close menu" onClick={onClose}><CloseRounded /></button>
        </div>
        <nav className="flex flex-col gap-1">{NAV[role].map((i) => <NavLink key={i.key} item={i} active={active} />)}</nav>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- global search */

function corpus(role) {
  const out = [];
  const ini = (n) => n.replace(/^(Dr|Prof)\.\s*/, "").split(" ").map((w) => w[0]).join("");
  if (role === "admin") {
    NAV.admin.forEach((n) => out.push({ group: "Pages", title: n.label, sub: n.section ? `Admin · ${n.section}` : "Admin", href: n.href || "#", icon: n.icon }));
    adminStudents.forEach((s) => out.push({ group: "Users", title: s.name, sub: `Student · ${s.roll} · ${s.email}`, href: `/mockups/admin?tab=students&student=${s.id}`, initials: ini(s.name) }));
    teachers.forEach((t) => out.push({ group: "Users", title: t.name, sub: `Teacher · ${t.email}`, href: "#", initials: ini(t.name) }));
    courses.forEach((c) => out.push({ group: "Courses", title: c.name, sub: `${c.code} · ${c.dept} · Semester ${c.semester}`, href: `/mockups/course-overview/${c.id}`, course: c }));
    courses.forEach((c) => out.push({ group: "Instances", title: `${c.code} ${c.instance}`, sub: `${teacherOf(c).name} · ${plural(flatLectures(c).length, "lecture")}`, href: c.id === 1 ? "/mockups/teacher/instance/1" : "#", icon: LibraryBooksOutlined }));
    courses.forEach((c) => flatLectures(c).forEach((l) => out.push({ group: "Lectures", title: l.title, sub: `${c.code} · ${l.key} · ${fmt(l.dur)}`, href: `/mockups/course_page/${c.id}?l=${l.key}`, course: c })));
    return out;
  }
  courses.forEach((c) => out.push({ group: "Courses", title: c.name, sub: `${c.code} · ${teacherOf(c).name}`, href: role === "teacher" && c.id === 1 ? "/mockups/teacher/instance/1" : `/mockups/course-overview/${c.id}`, course: c }));
  courses.forEach((c) => flatLectures(c).forEach((l) => out.push({ group: "Lectures", title: l.title, sub: `${c.code} · ${l.key} · ${fmt(l.dur)}`, href: `/mockups/course_page/${c.id}?l=${l.key}`, course: c })));
  teachers.forEach((t) => out.push({ group: "Teachers", title: t.name, sub: t.dept, href: "#", initials: ini(t.name) }));
  return out;
}

const HINT = {
  student: "Search courses, lectures, teachers",
  teacher: "Search your courses and lectures",
  admin: "Search users, courses, lectures, pages",
};

function useResults(role, q) {
  const all = useMemo(() => corpus(role), [role]);
  return useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    const words = t.split(/\s+/);
    // At most 5 per group, groups in corpus order.
    const seen = {};
    return all.filter((r) => words.every((w) => `${r.title} ${r.sub}`.toLowerCase().includes(w)))
      .filter((r) => (seen[r.group] = (seen[r.group] || 0) + 1) <= 5);
  }, [all, q]);
}

function ResultIcon({ r }) {
  if (r.course) return <span className="w-12 shrink-0"><Thumb course={r.course} /></span>;
  if (r.initials) return <Avatar initials={r.initials} size={32} />;
  const Icon = r.icon || ChevronRightRounded;
  return <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[--surface-2] text-[--ink-2]"><Icon fontSize="small" /></span>;
}

function Results({ results, q, cursor, setCursor, go, recent }) {
  if (!q.trim()) {
    return (
      <div className="p-2">
        <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-[--ink-3]">Recent</p>
        {recent.map((r) => (
          <Link key={r.title} href={r.href} className="mk-row flex items-center gap-3 rounded-lg px-2 py-2">
            <HistoryRounded fontSize="small" className="text-[--ink-3]" />
            <span className="truncate text-sm">{r.title}</span>
          </Link>
        ))}
        <p className="px-2 pb-1 pt-3 text-xs text-[--ink-3]">Tip: press <span className="mk-kbd">/</span> or <span className="mk-kbd">Ctrl K</span> anywhere to search.</p>
      </div>
    );
  }
  if (!results.length) return <p className="p-5 text-sm text-[--ink-2]">Nothing matches “{q}”. Try a course code like UCS405.</p>;
  let i = -1;
  const groups = [...new Set(results.map((r) => r.group))];
  return (
    <div className="max-h-[min(70vh,520px)] overflow-y-auto p-2" role="listbox">
      {groups.map((g) => (
        <div key={g}>
          <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-[--ink-3]">{g}</p>
          {results.filter((r) => r.group === g).map((r) => {
            i += 1;
            const idx = i;
            return (
              <button key={`${g}-${r.title}-${r.sub}`} type="button" role="option" aria-selected={cursor === idx} onMouseEnter={() => setCursor(idx)} onClick={() => go(r)}
                className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left ${cursor === idx ? "bg-[--pri-soft]" : ""}`}>
                <ResultIcon r={r} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{r.title}</span>
                  <span className="block truncate text-xs text-[--ink-3]">{r.sub}</span>
                </span>
                {cursor === idx && <span className="mk-kbd hidden sm:inline-flex">Enter</span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// One search box for every role, in the top bar. `/` or Ctrl/Cmd+K focuses it,
// arrows move, Enter opens, Escape closes. On a phone it opens full screen.
export function GlobalSearch({ role, initialQuery = "", initialOpen = false }) {
  const [q, setQ] = useState(initialQuery);
  const [open, setOpen] = useState(initialOpen);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const results = useResults(role, q);
  const router = useRouter();
  const box = useRef(null);
  const input = useRef(null);
  const phoneInput = useRef(null);

  const recent = role === "admin"
    ? [{ title: "Course requests", href: "#" }, { title: "Prof. Neha Gupta", href: "#" }, { title: "Users", href: "#" }]
    : [{ title: "Joins in practice", href: "/mockups/course_page/2?l=2.2" }, { title: "Database Management Systems", href: "/mockups/course-overview/2" }];

  useEffect(() => {
    const k = (e) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        if (window.innerWidth < 1024) setPhoneOpen(true); else { input.current?.focus(); setOpen(true); }
      }
    };
    const click = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    window.addEventListener("keydown", k);
    window.addEventListener("mousedown", click);
    return () => { window.removeEventListener("keydown", k); window.removeEventListener("mousedown", click); };
  }, []);
  useEffect(() => { if (initialOpen && window.innerWidth < 1024) setPhoneOpen(true); }, [initialOpen]);
  useEffect(() => { if (phoneOpen) phoneInput.current?.focus(); }, [phoneOpen]);
  useEffect(() => setCursor(0), [q]);

  const go = (r) => { setOpen(false); setPhoneOpen(false); if (r.href && r.href !== "#") router.push(r.href); };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => Math.min(c + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => Math.max(c - 1, 0)); }
    else if (e.key === "Enter" && results[cursor]) go(results[cursor]);
    else if (e.key === "Escape") { setOpen(false); setPhoneOpen(false); e.currentTarget.blur(); }
  };

  return (
    <>
      <div ref={box} className="relative hidden w-full max-w-xl lg:block">
        <label className="relative block">
          <span className="sr-only">Search</span>
          <SearchRounded fontSize="small" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[--ink-3]" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKey}
            placeholder={HINT[role]} className="mk-input h-10 bg-[--surface-2] pl-10 pr-16" role="combobox" aria-expanded={open} aria-controls="mk-search-results" />
          <span className="mk-kbd pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">Ctrl K</span>
        </label>
        {open && (
          <div id="mk-search-results" className="mk-card absolute left-0 right-0 top-12 z-40 overflow-hidden">
            <Results results={results} q={q} cursor={cursor} setCursor={setCursor} go={go} recent={recent} />
          </div>
        )}
      </div>
      <button type="button" className="mk-icon-btn lg:hidden" aria-label="Search" onClick={() => setPhoneOpen(true)}><SearchRounded /></button>
      {phoneOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[--surface] lg:hidden" role="dialog" aria-modal="true" aria-label="Search">
          <div className="flex h-16 items-center gap-2 border-b border-[--line] px-3">
            <button type="button" className="mk-icon-btn" aria-label="Close search" onClick={() => setPhoneOpen(false)}><CloseRounded /></button>
            <input ref={phoneInput} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder={HINT[role]} className="mk-input h-10 bg-[--surface-2]" aria-label="Search" />
          </div>
          <div className="flex-1 overflow-y-auto"><Results results={results} q={q} cursor={cursor} setCursor={setCursor} go={go} recent={recent} /></div>
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- shell */

// The one frame for every role: navy rail (the current app's soul), a light top
// bar with the global search, and bottom tabs on phones.
export function Shell({ role, active, crumbs, children, compact = false, searchQuery, searchOpen, hideTabs = false }) {
  const [menu, setMenu] = useState(false);
  const [rail, setRail] = useState(compact);
  const user = people[role];
  return (
    <ThemeRoot>
      <div className="flex min-h-screen">
        <Sidebar role={role} active={active} compact={rail} onToggle={() => setRail(!rail)} />
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-[--line] bg-[--surface]">
            <div className="flex h-16 items-center gap-2 px-3 sm:px-4 lg:gap-4 lg:px-6">
              <button type="button" className="mk-icon-btn lg:hidden" aria-label="Open menu" onClick={() => setMenu(true)}><MenuRounded /></button>
              <Link href="/mockups" className="mr-auto lg:hidden" aria-label="Mockups index"><Logo className="h-7" /></Link>
              {crumbs && (
                <nav aria-label="Breadcrumb" className="hidden min-w-0 shrink items-center gap-1 text-sm text-[--ink-3] xl:flex">
                  {crumbs.map((c, i) => (
                    <span key={c.label} className="flex min-w-0 items-center gap-1">
                      {i > 0 && <ChevronRightRounded fontSize="inherit" />}
                      {c.href ? <Link href={c.href} className="truncate hover:text-[--ink]">{c.label}</Link> : <span className="truncate font-medium text-[--ink]">{c.label}</span>}
                    </span>
                  ))}
                </nav>
              )}
              <div className="flex flex-1 justify-end lg:justify-center"><GlobalSearch role={role} initialQuery={searchQuery} initialOpen={searchOpen} /></div>
              <ThemeButton />
              <span className="hidden sm:block"><Avatar initials={user.initials} /></span>
            </div>
          </header>
          <main className="min-h-[calc(100dvh-4rem)]">{children}</main>
          {!hideTabs && <BottomTabs role={role} active={active} />}
        </div>
      </div>
      {menu && <Drawer role={role} active={active} onClose={() => setMenu(false)} />}
    </ThemeRoot>
  );
}

export function SectionHead({ title, action, sub }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3 sm:mb-4">
      <div>
        <h2 className="text-lg font-semibold sm:text-xl">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-[--ink-3]">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------------------------------------------------------------- lecture state */

export function lectureState(p, key) {
  if (!p) return "todo";
  if (p.done?.includes(key)) return "done";
  if (p.at?.key === key) return "current";
  return "todo";
}

// Watched tick, in-progress ring, or an empty circle.
export function StatusIcon({ state, size = 22 }) {
  if (state === "done") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Watched" role="img" className="shrink-0">
        <circle cx="12" cy="12" r="11" fill="var(--ok)" />
        <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="var(--surface)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (state === "current") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-label="In progress" role="img" className="shrink-0">
        <circle cx="12" cy="12" r="10" fill="none" stroke="var(--track)" strokeWidth="2.5" />
        <path d="M12 2 A10 10 0 0 1 21.5 15" fill="none" stroke="var(--pri-ink)" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M10 8.5v7l5.5-3.5z" fill="var(--pri-ink)" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-label="Not watched" role="img" className="shrink-0">
      <circle cx="12" cy="12" r="10" fill="none" stroke="var(--track)" strokeWidth="2" />
    </svg>
  );
}

export const initialsOf = (name) => name.replace(/^(Dr|Prof)\.\s*/, "").split(" ").map((w) => w[0]).join("");
