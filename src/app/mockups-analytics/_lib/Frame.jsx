'use client'
// The admin and teacher frame as it is on main, put together from the shell's own parts with a
// made-up person, because AppShell asks the server who is signed in. New here: the search field.
import '../../component/shell/shell.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import Sidebar, { MenuButton, SideHead } from '../../component/shell/Sidebar';
import Logo from '../../component/shell/Logo';
import UserMenu from '../../component/shell/UserMenu';
import { roleLabel } from '../../component/shell/nav';
import { moveSide } from '../../component/shell/sideMotion';
import { WIDE_QUERY, saveSide } from '../../component/shell/state';
import { keepTab } from './parts';

export const notHere = (what) => toast(`${what} is not part of this mockup`, { id: 'mockup' });
const WHO = {
    admin: { userId: 1, name: 'Admin A', email: 'admin.a@example.edu' },
    teacher: { userId: 200, name: 'Teacher A', email: 'teacher.a@example.edu' },
};

export default function Frame({ role, pathname, onSearch, legacy = false, children }) {
    const [rail, setRail] = useState(false);
    const [drawer, setDrawer] = useState(false);
    const shell = useRef(null);
    const drawerRef = useRef(null);
    const closeDrawer = useCallback(() => setDrawer(false), []);

    useEffect(() => setRail(document.documentElement.getAttribute('data-side') === 'rail'), []);
    useEffect(() => {
        if (!drawer) return undefined;
        const opener = document.activeElement;
        const box = drawerRef.current;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        box.querySelector('button')?.focus();
        const onKey = (e) => (e.key === 'Escape' ? closeDrawer() : keepTab(e, box));
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
            opener?.focus?.();
        };
    }, [drawer, closeDrawer]);

    const onSideMenu = () => {
        if (!window.matchMedia(WIDE_QUERY).matches) {
            setDrawer(true);
            return;
        }
        const side = rail ? 'full' : 'rail';
        moveSide(shell.current, side, () => document.documentElement.setAttribute('data-side', side));
        setRail(!rail);
        saveSide(window.localStorage, side);
    };
    // The entries lead to the real pages, which need a login: stay in the mockup instead.
    const stay = (event) => {
        const link = event.target.closest('a[href]');
        if (!link) return;
        event.preventDefault();
        event.stopPropagation();
        closeDrawer();
        if (link.getAttribute('aria-current') !== 'page') notHere(link.title || 'That page');
    };
    const logout = () => notHere('Logging out');
    const home = role === 'admin' ? '/admin-dashboard' : '/teacher-dashboard';
    const side = { role, pathname, guest: false, courses: [], onLogout: logout };

    return (
        <div ref={shell} className="a-shell theme-light an" onClickCapture={stay}>
            <Sidebar {...side} head={<SideHead onMenu={onSideMenu} menuLabel={rail ? 'Expand sidebar' : 'Collapse sidebar'} expanded={!rail} homeHref={home} />} />
            {drawer && (
                <>
                    <div className="a-scrim" onClick={closeDrawer} aria-hidden="true" />
                    <div className="a-drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-label="Menu">
                        <Sidebar {...side} head={<SideHead onMenu={closeDrawer} menuLabel="Close menu" expanded homeHref={home} />} />
                    </div>
                </>
            )}
            <div className="a-main">
                <header className="a-top">
                    <div className="a-top-row">
                        <MenuButton className="a-menu-btn" label="Open menu" expanded={drawer} onClick={() => setDrawer(true)} />
                        <a href={home} className="a-top-logo" aria-label="EduTube home"><Logo /></a>
                        {onSearch && (
                            <button type="button" className="a-search an-search" onClick={onSearch} aria-haspopup="dialog">
                                <SearchOutlined aria-hidden="true" />
                                <span>Search pages, people, courses and lectures</span>
                                <span className="a-kbd" aria-hidden="true">/</span>
                            </button>
                        )}
                        <div className="a-top-end">
                            {onSearch && (
                                <button type="button" className="a-icon-btn a-search-btn" aria-label="Search" onClick={onSearch}>
                                    <SearchOutlined aria-hidden="true" />
                                </button>
                            )}
                            <UserMenu
                                {...WHO[role]}
                                roleName={roleLabel(role)}
                                items={[
                                    { id: 'view', label: 'View as student', icon: VisibilityOutlined, onSelect: () => notHere('The student view') },
                                    { id: 'logout', label: 'Log out', icon: LogoutOutlined, onSelect: logout, separatorBefore: true },
                                ]}
                            />
                        </div>
                    </div>
                </header>
                <main className={legacy ? 'a-content a-legacy theme-light' : 'a-content'} id="main">
                    {legacy ? <div className="p-4 sm:p-6 lg:p-8">{children}</div> : children}
                </main>
            </div>
        </div>
    );
}
