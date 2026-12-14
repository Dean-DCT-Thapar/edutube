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
import SignInLink from '../SignInLink';
import Logo from './Logo';
import NavItem from './NavItem';
import { STUDENT_FOOT_NAV, STUDENT_NAV, activeCourseId, activeNavId } from './nav';

const ICONS = {
    home: HomeOutlined,
    browse: ExploreOutlined,
    teachers: SchoolOutlined,
    history: HistoryOutlined,
    profile: PersonOutlineOutlined,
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

/**
 * The student sidebar. `guest` is true once verify-auth finds no session: History, Profile and
 * "Your courses" need an account, and Sign in takes the place of Log out.
 */
export default function Sidebar({ pathname, guest, courses, head, onLogout, onNavigate, id }) {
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
                <div className="a-nav a-nav-courses">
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
                        <span>Sign in</span>
                    </SignInLink>
                ) : (
                    <NavItem icon={LogoutOutlined} label="Log out" onClick={onLogout} />
                )}
            </div>
        </nav>
    );
}
