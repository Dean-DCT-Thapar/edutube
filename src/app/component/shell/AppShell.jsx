'use client'
import './shell.css';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';
import frontendApi from '@/utils/frontendApiClient';
import { endVisit } from '@/lib/analytics';
import { isSignedOutError, verifyAuthOnce } from '@/utils/authStatus';
import Sidebar, { SideHead } from './Sidebar';
import TopBar from './TopBar';
import SearchPalette from './SearchPalette';
import { isCommandK, isSlash } from './keys';
import { roleLabel, sidebarCourses, staffNav } from './nav';
import { moveSide } from './sideMotion';
import { WIDE_QUERY, readCachedCourses, saveSide, writeCachedCourses } from './state';

// Who is signed in, kept from the last visit so the avatar shows at once (same key as the old top bar).
const IDENTITY_KEY = 'topbarIdentityCache';

function readIdentity() {
    try {
        const parsed = JSON.parse(window.localStorage.getItem(IDENTITY_KEY) ?? 'null');
        if (!parsed || typeof parsed !== 'object') return null;
        const { id = null, name = null, email = null, role = null, viewMode = null, actualRole = null } = parsed;
        return { id, name, email, role, viewMode, actualRole };
    } catch {
        return null;
    }
}

function writeIdentity(identity) {
    try {
        if (identity) window.localStorage.setItem(IDENTITY_KEY, JSON.stringify(identity));
        else window.localStorage.removeItem(IDENTITY_KEY);
    } catch {
        // Storage can be unavailable; the shell still works.
    }
}

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// How long the drawer takes to slide out (a-drawer-out in shell.css), after which it is removed.
const DRAWER_OUT_MS = 180;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The app shell of direction A: sidebar (full, icon rail or phone drawer), top bar, content.
 *
 * - `legacy` (default true): the page's content is not redesigned yet, so it stays in its old
 *   light look in both themes. Pages drop it as D3-D8 restyle them.
 * - `theme="light"`: the whole shell stays light and the toggle is hidden (teacher and admin
 *   pages until their redesign).
 * - `fill`: the content is exactly the screen's height below the top bar and scrolls inside
 *   itself (the lecture page).
 * - `name`: the signed-in person's name when the page already has it.
 * - `role="teacher"` or `"admin"`: that role's sidebar, home and user menu (with "View as
 *   student"), and no student search; the student course list is not fetched. Admins get their
 *   own search instead (SearchPalette): the top bar's field, "/" or Ctrl/Cmd+K.
 */
export default function AppShell({ children, name, legacy = true, theme, fill = false, role = 'student' }) {
    const pathname = usePathname();
    const router = useRouter();
    const [auth, setAuth] = useState(null);
    const [authState, setAuthState] = useState('unknown'); // then 'user' or 'guest'
    const [courses, setCourses] = useState([]);
    const [rail, setRail] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [drawerLeaving, setDrawerLeaving] = useState(false);
    const [switchingView, setSwitchingView] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const nav = staffNav(role);
    const staff = nav !== null;
    const adminSearch = role === 'admin';
    const shellRef = useRef(null);
    const topMenuRef = useRef(null);
    const openerRef = useRef(null);
    const drawerRef = useRef(null);

    // Before paint: what the last visit knew, so nothing jumps.
    useBrowserLayoutEffect(() => {
        const cached = readIdentity();
        if (cached) {
            setAuth(cached);
            const list = staff ? null : readCachedCourses(window.localStorage, cached.id);
            if (list) setCourses(list);
        }
        setRail(document.documentElement.getAttribute('data-side') === 'rail');
    }, [staff]);

    useEffect(() => {
        let cancelled = false;
        verifyAuthOnce()
            .then(async (current) => {
                if (cancelled) return;
                setAuth(current);
                setAuthState('user');
                writeIdentity(current);
                if (staff) return; // Teachers and admins have no "Your courses".
                try {
                    const data = await frontendApi.getUserData();
                    if (cancelled) return;
                    const list = sidebarCourses(data?.enrolled_courses);
                    setCourses(list);
                    writeCachedCourses(window.localStorage, current?.id, list);
                } catch {
                    // Keep what we had; the courses come back on the next page.
                }
            })
            .catch((error) => {
                if (cancelled) return;
                if (isSignedOutError(error)) {
                    // No session: forget whoever was here before.
                    setAuth(null);
                    setAuthState('guest');
                    setCourses([]);
                    writeIdentity(null);
                    writeCachedCourses(window.localStorage, null);
                    return;
                }
                setAuthState('user'); // A passing failure: keep the cached identity.
            });
        return () => {
            cancelled = true;
        };
    }, [staff]);

    const closeDrawer = useCallback(() => setDrawerOpen(false), []);

    useEffect(() => {
        setDrawerOpen(false);
    }, [pathname]);

    // The drawer is modal: Escape closes it, Tab stays inside, the page behind does not
    // scroll, and focus goes back to the button that opened it.
    useEffect(() => {
        if (!drawerOpen) return undefined;
        const body = document.body;
        const previousOverflow = body.style.overflow;
        body.style.overflow = 'hidden';
        const drawer = drawerRef.current;
        drawer?.querySelector(FOCUSABLE)?.focus({ preventScroll: true });

        const onKey = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                setDrawerOpen(false);
                return;
            }
            if (event.key !== 'Tab' || !drawer) return;
            const items = [...drawer.querySelectorAll(FOCUSABLE)];
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        const wide = window.matchMedia(WIDE_QUERY);
        const onWide = () => {
            if (wide.matches) setDrawerOpen(false);
        };
        document.addEventListener('keydown', onKey);
        wide.addEventListener('change', onWide);
        return () => {
            setDrawerLeaving(true);
            body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKey);
            wide.removeEventListener('change', onWide);
            const opener = openerRef.current;
            if (opener && document.contains(opener) && opener.offsetParent !== null) opener.focus();
            else topMenuRef.current?.focus();
        };
    }, [drawerOpen]);

    // Closed, the drawer stays just long enough to slide out.
    useEffect(() => {
        if (!drawerLeaving) return undefined;
        const timer = setTimeout(() => setDrawerLeaving(false), DRAWER_OUT_MS);
        return () => clearTimeout(timer);
    }, [drawerLeaving]);

    const openDrawer = (event) => {
        openerRef.current = event?.currentTarget ?? topMenuRef.current;
        setDrawerLeaving(false);
        setDrawerOpen(true);
    };

    const openSearch = useCallback(() => {
        setDrawerOpen(false); // One dialog at a time.
        setSearchOpen(true);
    }, []);
    const closeSearch = useCallback(() => setSearchOpen(false), []);

    useEffect(() => {
        if (!adminSearch) return undefined;
        const onKey = (event) => {
            if (!isSlash(event) && !isCommandK(event)) return;
            event.preventDefault();
            openSearch();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [adminSearch, openSearch]);

    // The sidebar's menu button: on wide screens it collapses to the rail or expands, and the
    // choice is kept; on tablets (always the rail) it opens the drawer.
    const onSideMenu = (event) => {
        if (!window.matchMedia(WIDE_QUERY).matches) {
            openDrawer(event);
            return;
        }
        const side = rail ? 'full' : 'rail';
        moveSide(shellRef.current, side, () => document.documentElement.setAttribute('data-side', side));
        setRail(side === 'rail');
        saveSide(window.localStorage, side);
    };

    const logout = async () => {
        toast.loading('Logging out...', { id: 'logout' });
        try {
            endVisit();
            await fetch('/api/logout', { method: 'POST' });
            writeIdentity(null);
            try {
                // Tokens an older build kept here.
                window.localStorage.removeItem('adminToken');
                window.localStorage.removeItem('token');
            } catch {
                // Storage can be unavailable.
            }
            writeCachedCourses(window.localStorage, null);
            toast.success('Logged out successfully', { id: 'logout' });
            router.push('/login');
        } catch {
            toast.error('Logout failed', { id: 'logout' });
        }
    };

    // Teachers and admins see the student pages as the preview student, then come back with
    // the banner's "Exit student view".
    const viewAsStudent = async () => {
        if (switchingView) return;
        setSwitchingView(true);
        try {
            const response = await frontendApi.startStudentViewMode();
            const who = response?.viewMode?.targetUserEmail;
            toast.success(who ? `Now viewing as ${who}` : 'Now viewing as a student');
            router.push('/dashboard');
        } catch (error) {
            toast.error(error?.data?.message || error.message || 'Failed to enter student view mode');
        } finally {
            setSwitchingView(false);
        }
    };

    const guest = authState === 'guest';
    const homeHref = staff ? nav.home : guest ? '/' : '/dashboard';
    const forcedLight = theme === 'light';
    const userMenu = staff
        ? {
              roleName: roleLabel(role),
              items: [
                  {
                      id: 'view-as-student',
                      label: switchingView ? 'Switching...' : 'View as student',
                      icon: VisibilityOutlined,
                      onSelect: viewAsStudent,
                      disabled: switchingView,
                  },
                  { id: 'logout', label: 'Log out', icon: LogoutOutlined, onSelect: logout, separatorBefore: true },
              ],
          }
        : null;

    return (
        <div ref={shellRef} className={['a-shell', forcedLight && 'theme-light', fill && 'a-fill'].filter(Boolean).join(' ')}>
            <Sidebar
                role={role}
                pathname={pathname}
                guest={guest}
                courses={courses}
                onLogout={logout}
                head={
                    <SideHead
                        onMenu={onSideMenu}
                        menuLabel={rail ? 'Expand sidebar' : 'Collapse sidebar'}
                        expanded={!rail}
                        homeHref={homeHref}
                    />
                }
            />
            {(drawerOpen || drawerLeaving) && (
                <>
                    <div className="a-scrim" data-leaving={!drawerOpen || undefined} onClick={closeDrawer} aria-hidden="true" />
                    <div
                        className="a-drawer"
                        data-leaving={!drawerOpen || undefined}
                        inert={!drawerOpen}
                        ref={drawerRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Menu"
                    >
                        <Sidebar
                            role={role}
                            pathname={pathname}
                            guest={guest}
                            courses={courses}
                            onLogout={logout}
                            onNavigate={closeDrawer}
                            head={<SideHead onMenu={closeDrawer} menuLabel="Close menu" expanded homeHref={homeHref} />}
                        />
                    </div>
                </>
            )}
            {adminSearch && searchOpen && <SearchPalette onClose={closeSearch} />}
            <div className="a-main">
                <TopBar
                    auth={auth}
                    authState={authState}
                    name={name}
                    homeHref={homeHref}
                    onOpenMenu={openDrawer}
                    menuOpen={drawerOpen}
                    menuRef={topMenuRef}
                    showThemeToggle={!forcedLight}
                    showSearch={!staff}
                    onOpenSearch={adminSearch ? openSearch : undefined}
                    userMenu={userMenu}
                />
                <main className={legacy ? 'a-content a-legacy theme-light' : 'a-content'} id="main">
                    {children}
                </main>
            </div>
        </div>
    );
}
