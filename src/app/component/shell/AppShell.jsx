'use client'
import './shell.css';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import frontendApi from '@/utils/frontendApiClient';
import { isSignedOutError, verifyAuthOnce } from '@/utils/authStatus';
import Sidebar, { SideHead } from './Sidebar';
import TopBar from './TopBar';
import { sidebarCourses } from './nav';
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
 */
export default function AppShell({ children, name, legacy = true, theme, fill = false }) {
    const pathname = usePathname();
    const router = useRouter();
    const [auth, setAuth] = useState(null);
    const [authState, setAuthState] = useState('unknown'); // then 'user' or 'guest'
    const [courses, setCourses] = useState([]);
    const [rail, setRail] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const topMenuRef = useRef(null);
    const openerRef = useRef(null);
    const drawerRef = useRef(null);

    // Before paint: what the last visit knew, so nothing jumps.
    useBrowserLayoutEffect(() => {
        const cached = readIdentity();
        if (cached) {
            setAuth(cached);
            const list = readCachedCourses(window.localStorage, cached.id);
            if (list) setCourses(list);
        }
        setRail(document.documentElement.getAttribute('data-side') === 'rail');
    }, []);

    useEffect(() => {
        let cancelled = false;
        verifyAuthOnce()
            .then(async (current) => {
                if (cancelled) return;
                setAuth(current);
                setAuthState('user');
                writeIdentity(current);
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
    }, []);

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
        drawer?.querySelector(FOCUSABLE)?.focus();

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
            body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKey);
            wide.removeEventListener('change', onWide);
            const opener = openerRef.current;
            if (opener && document.contains(opener) && opener.offsetParent !== null) opener.focus();
            else topMenuRef.current?.focus();
        };
    }, [drawerOpen]);

    const openDrawer = (event) => {
        openerRef.current = event?.currentTarget ?? topMenuRef.current;
        setDrawerOpen(true);
    };

    // The sidebar's menu button: on wide screens it collapses to the rail or expands, and the
    // choice is kept; on tablets (always the rail) it opens the drawer.
    const onSideMenu = (event) => {
        if (!window.matchMedia(WIDE_QUERY).matches) {
            openDrawer(event);
            return;
        }
        const next = !rail;
        setRail(next);
        document.documentElement.setAttribute('data-side', next ? 'rail' : 'full');
        saveSide(window.localStorage, next ? 'rail' : 'full');
    };

    const logout = async () => {
        toast.loading('Logging out...', { id: 'logout' });
        try {
            await fetch('/api/logout', { method: 'POST' });
            writeIdentity(null);
            writeCachedCourses(window.localStorage, null);
            toast.success('Logged out successfully', { id: 'logout' });
            router.push('/login');
        } catch {
            toast.error('Logout failed', { id: 'logout' });
        }
    };

    const guest = authState === 'guest';
    const homeHref = guest ? '/' : '/dashboard';
    const forcedLight = theme === 'light';

    return (
        <div className={['a-shell', forcedLight && 'theme-light', fill && 'a-fill'].filter(Boolean).join(' ')}>
            <Sidebar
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
            {drawerOpen && (
                <>
                    <div className="a-scrim" onClick={closeDrawer} aria-hidden="true" />
                    <div className="a-drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-label="Menu">
                        <Sidebar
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
                />
                <main className={legacy ? 'a-content a-legacy theme-light' : 'a-content'} id="main">
                    {children}
                </main>
            </div>
        </div>
    );
}
