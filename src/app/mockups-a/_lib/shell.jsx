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
import { Avatar, TINTS } from "./avatar";
import { student, courses, enrolledIds, courseMonogram } from "./data";

export const BASE = "/mockups-a";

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

function Sidebar({ active, withLogo = true }) {
  const mine = enrolledIds.map((id) => courses.find((c) => c.id === id));
  return (
    <nav className="a-side" aria-label="Main">
      {withLogo && (
        <div className="a-side-head">
          <Link href={`${BASE}/dashboard`} aria-label="EduTube home">
            <Logo />
          </Link>
        </div>
      )}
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

export function Shell({ active, children }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // ?nav=open shows the phone drawer (for review screenshots).
    if (new URLSearchParams(window.location.search).get("nav") === "open") setOpen(true);
  }, []);

  return (
    <div className="a-shell">
      <Sidebar active={active} />
      {open && (
        <>
          <div className="a-scrim" onClick={() => setOpen(false)} />
          <div className="a-drawer">
            <Sidebar active={active} />
          </div>
        </>
      )}
      <div className="a-main">
        <header className="a-top">
          <button type="button" className="a-icon-btn a-menu-btn" aria-label="Open menu" onClick={() => setOpen(true)}>
            <MenuOutlined />
          </button>
          <Link href={`${BASE}/dashboard`} className="a-top-logo" aria-label="EduTube home">
            <Logo />
          </Link>
          <form className="a-search" role="search" action={`${BASE}/browse`}>
            <SearchOutlined />
            <input name="q" type="search" placeholder="Search courses, lectures and teachers" aria-label="Search" />
            <span className="a-kbd" aria-hidden="true">
              /
            </span>
          </form>
          <div className="a-top-end">
            <Link href={`${BASE}/browse`} className="a-icon-btn a-search-btn" aria-label="Search">
              <SearchOutlined />
            </Link>
            <ThemeToggle />
            <Link href={`${BASE}/profile`} aria-label="Your profile" style={{ display: "inline-flex", padding: 2 }}>
              <Avatar avatar={student.avatar} name={student.name} size={32} />
            </Link>
          </div>
        </header>
        <main className="a-content">{children}</main>
      </div>
    </div>
  );
}
