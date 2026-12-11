"use client";
import Link from "next/link";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { ThemeRoot, ThemeButton, Logo } from "./_lib/ui";

const VIEWS = [
  { role: "Student", items: [
    { name: "Home", what: "Resume where you left off, progress on every course", href: "/mockups/dashboard" },
    { name: "Course overview", what: "Chapters with watched ticks and one Resume button", href: "/mockups/course-overview/2" },
    { name: "Course with no lectures", what: "The empty state", href: "/mockups/course-overview/6" },
    { name: "Player", what: "Lecture list beside the video, notes, Next always in reach", href: "/mockups/course_page/2?l=2.2" },
    { name: "Browse", what: "Search, department filters, progress on saved courses", href: "/mockups/browse" },
  ] },
  { role: "Teacher", items: [
    { name: "Course instance", what: "Add a lecture or a playlist, reorder, fix broken videos", href: "/mockups/teacher/instance/1" },
    { name: "Add a lecture", what: "The dialog with a pasted link", href: "/mockups/teacher/instance/1?add=video" },
    { name: "Insights", what: "How students watch this batch", href: "/mockups/teacher/instance/1?tab=insights" },
  ] },
  { role: "Admin", items: [
    { name: "Analytics overview", what: "KPIs, when students watch, daily active", href: "/mockups/admin" },
    { name: "Global search", what: "Press / or Ctrl K anywhere", href: "/mockups/admin?q=neha" },
    { name: "Students", what: "Find a student, then their activity", href: "/mockups/admin?tab=students" },
    { name: "One student", what: "Activity, courses, lookup logged", href: "/mockups/admin?tab=students&student=11" },
    { name: "Content", what: "Top courses, where viewers leave, what's broken", href: "/mockups/admin?tab=content" },
    { name: "Server", what: "Health, load and recent errors", href: "/mockups/admin?tab=server" },
  ] },
];

export default function MockupIndex() {
  return (
    <ThemeRoot>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex items-center justify-between">
          <Logo className="h-9" />
          <ThemeButton />
        </div>
        <h1 className="mt-8 text-3xl font-semibold sm:text-4xl">Study-first EduTube</h1>
        <p className="mt-3 max-w-2xl text-[15px] text-[--ink-2]">
          Clickable mockups of the redesign: one look for students, teachers and admins, readable contrast and a dark mode.
          Everything here is made-up demo data and nothing is saved. The live pages are unchanged.
        </p>
        <p className="mt-3 text-sm text-[--ink-3]">
          Open any view in <Link className="font-medium text-[--pri-ink] underline" href="/mockups/dashboard?theme=light">light</Link> or{" "}
          <Link className="font-medium text-[--pri-ink] underline" href="/mockups/dashboard?theme=dark">dark</Link> (add <span className="mk-kbd">?theme=dark</span>), or use the moon button.
        </p>
        <div className="mt-8 space-y-8">
          {VIEWS.map((g) => (
            <section key={g.role}>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[--ink-3]">{g.role}</h2>
              <ul className="mk-card mt-2 divide-y divide-[--line] overflow-hidden">
                {g.items.map((v) => (
                  <li key={v.href}>
                    <Link href={v.href} className="mk-row flex items-center gap-4 px-4 py-3.5 sm:px-5">
                      <span className="min-w-0 flex-1"><span className="block font-medium">{v.name}</span><span className="block text-sm text-[--ink-2]">{v.what}</span></span>
                      <ArrowForwardRounded fontSize="small" className="text-[--ink-3]" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </ThemeRoot>
  );
}
