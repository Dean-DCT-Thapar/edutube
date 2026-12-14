'use client'
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import LoginOutlined from '@mui/icons-material/LoginOutlined';
import frontendApi from '@/utils/frontendApiClient';
import { safeInternalPath } from '@/utils/safeRedirect';
import SignInLink from '../SignInLink';
import Avatar from '../Avatar';
import Logo from './Logo';
import UserMenu from './UserMenu';
import ThemeToggle from './ThemeToggle';
import { MenuButton } from './Sidebar';
import { searchHref } from './nav';

function isTyping(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/** An admin or teacher looking at the student pages as one student, with the way back. */
function ViewModeBanner({ auth }) {
    const router = useRouter();
    const [exiting, setExiting] = useState(false);

    const exit = async () => {
        try {
            setExiting(true);
            const response = await frontendApi.stopStudentViewMode();
            toast.success('Exited student view mode');
            const returnTo = safeInternalPath(new URLSearchParams(window.location.search).get('returnTo'));
            if (returnTo) router.push(returnTo);
            else if (response.actualRole === 'admin') router.push('/admin-dashboard');
            else if (response.actualRole === 'teacher') router.push('/teacher-dashboard');
            else router.push('/dashboard');
        } catch (error) {
            toast.error(error?.data?.message || error.message || 'Failed to exit student view mode');
        } finally {
            setExiting(false);
        }
    };

    return (
        <div className="a-viewmode" role="status">
            <span>
                Signed in as {auth.actualRole} and viewing as student ({auth.viewMode.targetUserEmail}).
            </span>
            <button type="button" className="a-btn a-btn-secondary a-btn-sm" onClick={exit} disabled={exiting}>
                {exiting ? 'Exiting...' : 'Exit student view'}
            </button>
        </div>
    );
}

/**
 * The top bar: search (submits to /browse?q=, "/" focuses it), the theme toggle and the
 * signed-in person (or Sign in). On phones it also has the menu button for the drawer.
 * Teacher and admin pages pass `showSearch={false}` (the search finds student pages) and a
 * `userMenu` ({ roleName, items }), which turns the avatar into a menu.
 */
export default function TopBar({
    auth,
    authState,
    name,
    homeHref,
    onOpenMenu,
    menuOpen,
    menuRef,
    showThemeToggle = true,
    showSearch = true,
    userMenu = null,
}) {
    const router = useRouter();
    const inputRef = useRef(null);
    const [query, setQuery] = useState('');

    useEffect(() => {
        const onKey = (event) => {
            if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
            const input = inputRef.current;
            if (!input || input.offsetParent === null) return; // Hidden on phones.
            event.preventDefault();
            input.focus();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    useEffect(() => {
        // On Browse, show the search that is running there.
        const q = new URLSearchParams(window.location.search).get('q');
        if (q && window.location.pathname === '/browse') setQuery(q);
    }, []);

    const submit = (event) => {
        event.preventDefault();
        inputRef.current?.blur();
        router.push(searchHref(query));
    };

    const displayName = name || auth?.name || '';

    return (
        <header className="a-top">
            <div className="a-top-row">
                <MenuButton onClick={onOpenMenu} label="Open menu" expanded={menuOpen} className="a-menu-btn" buttonRef={menuRef} />
                <Link href={homeHref} className="a-top-logo" aria-label="EduTube home">
                    <Logo />
                </Link>
                {showSearch && (
                    <form className="a-search" role="search" action="/browse" onSubmit={submit}>
                        <SearchOutlined aria-hidden="true" />
                        <input
                            ref={inputRef}
                            name="q"
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search courses, lectures and teachers"
                            aria-label="Search"
                            autoComplete="off"
                        />
                        <span className="a-kbd" aria-hidden="true">/</span>
                    </form>
                )}
                <div className="a-top-end">
                    {showSearch && (
                        <Link href="/browse" className="a-icon-btn a-search-btn" aria-label="Search">
                            <SearchOutlined aria-hidden="true" />
                        </Link>
                    )}
                    {showThemeToggle && <ThemeToggle />}
                    {authState === 'guest' ? (
                        <SignInLink className="a-btn a-btn-primary a-btn-sm">
                            <LoginOutlined aria-hidden="true" />
                            Sign in
                        </SignInLink>
                    ) : auth && userMenu ? (
                        <UserMenu
                            userId={auth.id}
                            name={displayName}
                            email={auth.email}
                            roleName={userMenu.roleName}
                            items={userMenu.items}
                        />
                    ) : auth ? (
                        <Link href="/profile" className="a-me" aria-label="Your profile" title={displayName || 'Your profile'}>
                            <Avatar userId={auth.id} name={displayName || auth.email} size={32} />
                        </Link>
                    ) : (
                        // Same footprint as the avatar while we find out who this is.
                        <span className="a-me-slot" aria-hidden="true" />
                    )}
                </div>
            </div>
            {auth?.viewMode?.active && <ViewModeBanner auth={auth} />}
        </header>
    );
}
