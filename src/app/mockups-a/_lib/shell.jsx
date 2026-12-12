"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import HomeOutlined from "@mui/icons-material/HomeOutlined";
import ExploreOutlined from "@mui/icons-material/ExploreOutlined";
import SchoolOutlined from "@mui/icons-material/SchoolOutlined";
import HistoryOutlined from "@mui/icons-material/HistoryOutlined";
import PersonOutlineOutlined from "@mui/icons-material/PersonOutlineOutlined";
import LogoutOutlined from "@mui/icons-material/LogoutOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import MenuOutlined from "@mui/icons-material/MenuOutlined";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import SpaceDashboardOutlined from "@mui/icons-material/SpaceDashboardOutlined";
import VideoLibraryOutlined from "@mui/icons-material/VideoLibraryOutlined";
import GroupOutlined from "@mui/icons-material/GroupOutlined";
import InboxOutlined from "@mui/icons-material/InboxOutlined";
import { Avatar, TINTS } from "./avatar";
import { student, admin, courses, enrolledIds, courseMonogram } from "./data";

export const BASE = "/mockups-a";

// The sidebar's collapsed state (the 72px icon rail) is kept per browser, like YouTube.
// layout.jsx applies it before first paint; ?side=rail or ?side=full overrides it.
const SIDE_KEY = "edutube-sidebar";
const WIDE = "(min-width: 1100px)";

function Logo() {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="a-logo a-logo-light" src="/main-site-logo.svg" alt="Thapar EduTube" width="128" height="26" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="a-logo a-logo-dark" src="/mockups-a/logo-on-dark.svg" alt="Thapar EduTube" width="128" height="26" />
    </>
  );
}

function NavItem({ href, icon: Icon, label, active, children }) {
  return (
    <Link href={href} className="a-nav-item" aria-current={active ? "page" : undefined}>
      {Icon ? <Icon /> : children}
      <span>{label}</span>
    </Link>
  );
}

function MenuButton({ onClick, label, expanded, className = "a-side-toggle" }) {
  return (
    <button type="button" className={`a-icon-btn ${className}`} aria-label={label} aria-expanded={expanded} onClick={onClick}>
      <MenuOutlined />
    </button>
  );
}

function SideHead({ onMenu, menuLabel, expanded }) {
  return (
    <div className="a-side-head">
      <MenuButton onClick={onMenu} label={menuLabel} expanded={expanded} />
      <Link href={`${BASE}/dashboard`} className="a-side-logo" aria-label="EduTube home">
        <Logo />
      </Link>
    </div>
  );
}

function AdminNav({ active }) {
  return (
    <>
      <div className="a-nav">
        <NavItem href="#" icon={SpaceDashboardOutlined} label="Overview" active={active === "overview"} />
        <NavItem href={`${BASE}/admin/courses/2`} icon={VideoLibraryOutlined} label="Courses" active={active === "courses"} />
        <NavItem href="#" icon={SchoolOutlined} label="Teachers" active={active === "teachers"} />
        <NavItem href="#" icon={GroupOutlined} label="Students" active={active === "students"} />
        <NavItem href="#" icon={InboxOutlined} label="Course requests" active={active === "requests"} />
      </div>
      <div className="a-nav-sep" />
      <div className="a-nav">
        <NavItem href="#" icon={PersonOutlineOutlined} label="Profile" active={active === "profile"} />
        <NavItem href="#" icon={LogoutOutlined} label="Log out" />
      </div>
    </>
  );
}

function Sidebar({ active, role, head }) {
  const mine = enrolledIds.map((id) => courses.find((c) => c.id === id));
  if (role === "admin") {
    return (
      <nav className="a-side" aria-label="Main">
        {head}
        <AdminNav active={active} />
      </nav>
    );
  }
  return (
    <nav className="a-side" aria-label="Main">
      {head}
      <div className="a-nav">
        <NavItem href={`${BASE}/dashboard`} icon={HomeOutlined} label="Home" active={active === "home"} />
        <NavItem href={`${BASE}/browse`} icon={ExploreOutlined} label="Browse" active={active === "browse"} />
        <NavItem href="#" icon={SchoolOutlined} label="Teachers" active={active === "teachers"} />
        <NavItem href="#" icon={HistoryOutlined} label="History" active={active === "history"} />
      </div>
      <div className="a-nav a-nav-courses">
        <div className="a-nav-label">Your courses</div>
        {mine.map((c, i) => (
          <NavItem
            key={c.id}
            href={`${BASE}/course-overview/${c.id}`}
            label={c.name}
            active={active === `course-${c.id}`}
          >
            <span className="a-mono" style={{ background: `#${TINTS[i % TINTS.length]}` }} aria-hidden="true">
              {courseMonogram(c)}
            </span>
          </NavItem>
        ))}
      </div>
      <div className="a-nav-sep" />
      <div className="a-nav">
        <NavItem href={`${BASE}/profile`} icon={PersonOutlineOutlined} label="Profile" active={active === "profile"} />
        <NavItem href="#" icon={LogoutOutlined} label="Log out" />
      </div>
    </nav>
  );
}

function ThemeToggle() {
  const flip = () => {
    const root = document.documentElement;
    const current =
      root.getAttribute("data-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    root.setAttribute("data-theme", current === "dark" ? "light" : "dark");
  };
  return (
    <button type="button" className="a-icon-btn" onClick={flip} aria-label="Switch light or dark theme">
      <DarkModeOutlined className="a-when-light" />
      <LightModeOutlined className="a-when-dark" />
    </button>
  );
}

export function Shell({ active, role = "student", children }) {
  const [open, setOpen] = useState(false);
  const [rail, setRail] = useState(false);
  const user = role === "admin" ? admin : student;

  useEffect(() => {
    // ?nav=open shows the drawer below 1100px (for review screenshots);
    // wide screens keep the rail or full sidebar.
    if (new URLSearchParams(window.location.search).get("nav") === "open" && !window.matchMedia(WIDE).matches) setOpen(true);
    setRail(document.documentElement.getAttribute("data-side") === "rail");
  }, []);

  // Wide screens: collapse to the rail or expand, and remember it. Narrower: open the drawer.
  const toggle = () => {
    if (!window.matchMedia(WIDE).matches) {
      setOpen(true);
      return;
    }
    const next = !rail;
    setRail(next);
    document.documentElement.setAttribute("data-side", next ? "rail" : "full");
    try {
      localStorage.setItem(SIDE_KEY, next ? "rail" : "full");
    } catch {}
  };

  return (
    <div className="a-shell">
      <Sidebar
        active={active}
        role={role}
        head={<SideHead onMenu={toggle} menuLabel={rail ? "Expand sidebar" : "Collapse sidebar"} expanded={!rail} />}
      />
      {open && (
        <>
          <div className="a-scrim" onClick={() => setOpen(false)} />
          <div className="a-drawer">
            <Sidebar
              active={active}
              role={role}
              head={<SideHead onMenu={() => setOpen(false)} menuLabel="Close menu" expanded />}
            />
          </div>
        </>
      )}
      <div className="a-main">
        <header className="a-top">
          <MenuButton onClick={() => setOpen(true)} label="Open menu" expanded={open} className="a-menu-btn" />
          <Link href={`${BASE}/dashboard`} className="a-top-logo" aria-label="EduTube home">
            <Logo />
          </Link>
          <form className="a-search" role="search" action={`${BASE}/browse`}>
            <SearchOutlined />
            <input
              name="q"
              type="search"
              placeholder={role === "admin" ? "Search courses, teachers and students" : "Search courses, lectures and teachers"}
              aria-label="Search"
            />
            <span className="a-kbd" aria-hidden="true">
              /
            </span>
          </form>
          <div className="a-top-end">
            <Link href={`${BASE}/browse`} className="a-icon-btn a-search-btn" aria-label="Search">
              <SearchOutlined />
            </Link>
            <ThemeToggle />
            <Link
              href={role === "admin" ? "#" : `${BASE}/profile`}
              aria-label="Your profile"
              style={{ display: "inline-flex", padding: 2 }}
            >
              <Avatar avatar={user.avatar} name={user.name} size={32} />
            </Link>
          </div>
        </header>
        <main className="a-content">{children}</main>
      </div>
    </div>
  );
}
