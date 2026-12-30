'use client'
import Link from 'next/link';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import ExploreOutlined from '@mui/icons-material/ExploreOutlined';
import SchoolOutlined from '@mui/icons-material/SchoolOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import PersonOutlineOutlined from '@mui/icons-material/PersonOutlineOutlined';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';
import LoginOutlined from '@mui/icons-material/LoginOutlined';
import MenuOutlined from '@mui/icons-material/MenuOutlined';
import SpaceDashboardOutlined from '@mui/icons-material/SpaceDashboardOutlined';
import InsightsOutlined from '@mui/icons-material/InsightsOutlined';
import VideoLibraryOutlined from '@mui/icons-material/VideoLibraryOutlined';
import GroupOutlined from '@mui/icons-material/GroupOutlined';
import InboxOutlined from '@mui/icons-material/InboxOutlined';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import VpnKeyOutlined from '@mui/icons-material/VpnKeyOutlined';
import MonitorHeartOutlined from '@mui/icons-material/MonitorHeartOutlined';
import SignInLink from '../SignInLink';
import Logo from './Logo';
import NavItem, { NavLabel } from './NavItem';
import { STUDENT_FOOT_NAV, STUDENT_NAV, activeCourseId, activeNavId, staffNav } from './nav';

const ICONS = {
    home: HomeOutlined,
    browse: ExploreOutlined,
    teachers: SchoolOutlined,
    history: HistoryOutlined,
    profile: PersonOutlineOutlined,
};

// Teacher and admin entries (ids from TEACHER_NAV and ADMIN_NAV).
const STAFF_ICONS = {
    overview: SpaceDashboardOutlined,
    analytics: InsightsOutlined,
    courses: VideoLibraryOutlined,
    teachers: SchoolOutlined,
    users: GroupOutlined,
    requests: InboxOutlined,
    settings: SettingsOutlined,
    'cli-keys': VpnKeyOutlined,
    monitoring: MonitorHeartOutlined,
};

export function MenuButton({ onClick, label, expanded, className = 'a-side-toggle', buttonRef }) {
    return (
        <button
            ref={buttonRef}
            type="button"
            className={`a-icon-btn ${className}`}
            aria-label={label}
            title={label}
            aria-expanded={expanded}
            onClick={onClick}
        >
            <MenuOutlined aria-hidden="true" />
        </button>
    );
}

export function SideHead({ onMenu, menuLabel, expanded, homeHref, menuRef }) {
    return (
        <div className="a-side-head">
            <MenuButton onClick={onMenu} label={menuLabel} expanded={expanded} buttonRef={menuRef} />
            <Link href={homeHref} className="a-side-logo" aria-label="EduTube home">
                <Logo />
            </Link>
        </div>
    );
}

/** The teacher or admin sidebar: the role's groups with a separator between them, then Log out. */
function StaffSidebar({ nav, pathname, head, onLogout, onNavigate, id }) {
    const active = activeNavId(pathname, nav.groups.flat());
    const last = nav.groups.length - 1;
    return (
        <nav className="a-side" aria-label="Main" id={id}>
            {head}
            {nav.groups.map((group, i) => (
                <div key={group[0].id}>
                    {i > 0 && <div className="a-nav-sep" />}
                    <div className="a-nav">
                        {group.map((item) => (
                            <NavItem
                                key={item.id}
                                href={item.href}
                                icon={STAFF_ICONS[item.id]}
                                label={item.label}
                                active={active === item.id}
                                onClick={onNavigate}
                            />
                        ))}
                        {i === last && <NavItem icon={LogoutOutlined} label="Log out" onClick={onLogout} />}
                    </div>
                </div>
            ))}
        </nav>
    );
}

/**
 * The sidebar: the teacher or admin one when `role` says so, otherwise the student one.
 * For students, `guest` is true once verify-auth finds no session: History, Profile and
 * "Your courses" need an account, and Sign in takes the place of Log out.
 */
export default function Sidebar({ pathname, guest, courses, head, onLogout, onNavigate, id, role = 'student' }) {
    const nav = staffNav(role);
    if (nav) return <StaffSidebar nav={nav} pathname={pathname} head={head} onLogout={onLogout} onNavigate={onNavigate} id={id} />;
    const active = activeNavId(pathname, [...STUDENT_NAV, ...STUDENT_FOOT_NAV]);
    const activeCourse = activeCourseId(pathname);
    const visible = (item) => !(guest && item.signedInOnly);

    return (
        <nav className="a-side" aria-label="Main" id={id}>
            {head}
            <div className="a-nav">
                {STUDENT_NAV.filter(visible).map((item) => (
                    <NavItem
                        key={item.id}
                        href={item.href}
                        icon={ICONS[item.id]}
                        label={item.label}
                        active={active === item.id}
                        onClick={onNavigate}
                    />
                ))}
            </div>
            {!guest && courses.length > 0 && (
                <div className="a-nav-courses">
                    <div className="a-nav">
                        <div className="a-nav-label">Your courses</div>
                        {courses.map((c) => (
                            <NavItem
                                key={c.id}
                                href={c.href}
                                label={c.name}
                                active={activeCourse === String(c.id)}
                                onClick={onNavigate}
                            >
                                <span className="a-mono" style={{ background: c.tint }} aria-hidden="true">
                                    {c.monogram}
                                </span>
                            </NavItem>
                        ))}
                    </div>
                </div>
            )}
            <div className="a-nav-sep" />
            <div className="a-nav">
                {STUDENT_FOOT_NAV.filter(visible).map((item) => (
                    <NavItem
                        key={item.id}
                        href={item.href}
                        icon={ICONS[item.id]}
                        label={item.label}
                        active={active === item.id}
                        onClick={onNavigate}
                    />
                ))}
                {guest ? (
                    <SignInLink className="a-nav-item" title="Sign in">
                        <LoginOutlined aria-hidden="true" />
                        <NavLabel>Sign in</NavLabel>
                    </SignInLink>
                ) : (
                    <NavItem icon={LogoutOutlined} label="Log out" onClick={onLogout} />
                )}
            </div>
        </nav>
    );
}
