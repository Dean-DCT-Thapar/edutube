'use client'
// The student sidebar from before the redesign (edutube b84a351), for the old look
// (src/utils/look.js); used by LegacyStudentFrame. Goes away when the redesign ships.
import React, { useState, useEffect } from 'react'
import MenuIcon from '@mui/icons-material/Menu';
import HomeIcon from '@mui/icons-material/Home';
import SearchIcon from '@mui/icons-material/Search';
import SettingsAccessibilityIcon from '@mui/icons-material/SettingsAccessibility';
import DvrSharpIcon from '@mui/icons-material/DvrSharp';
import PersonIcon from '@mui/icons-material/Person';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import LoginRounded from '@mui/icons-material/LoginRounded';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { endVisit } from '@/lib/analytics';
import { isSignedOutError, verifyAuthOnce } from '@/utils/authStatus';
import SignInLink from '@/app/component/SignInLink';

// Pages that only make sense with an account; guests don't see them in the menu.
const SIGNED_IN_ONLY = new Set(['/profile', '/watchHistory']);

const SideBar = () => {
  const SIDEBAR_COLLAPSED_KEY = 'studentSidebarCollapsed';
  const [isOpen, setIsOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    const mobile = window.innerWidth < 1024;
    if (mobile) return false;
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) !== 'true';
  });
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth < 1024;
  });
  const [isHydrated, setIsHydrated] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    verifyAuthOnce()
      .then(() => { if (!cancelled) setIsGuest(false); })
      .catch((error) => { if (!cancelled && isSignedOutError(error)) setIsGuest(true); });
    return () => { cancelled = true; };
  }, []);


  // Handle hydration and initial setup
  useEffect(() => {
    setIsHydrated(true);
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) {
        setIsOpen((prev) => (prev ? false : prev));
        return;
      }
      const storedCollapsed = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
      const nextOpenState = storedCollapsed !== 'true';
      setIsOpen((prev) => (prev === nextOpenState ? prev : nextOpenState));
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Sync sidebar state event when isOpen changes
  useEffect(() => {
    if (!isHydrated) return;
    // defer dispatch to avoid updating during render
    const evt = new CustomEvent('sidebarState', { detail: isOpen });
    setTimeout(() => window.dispatchEvent(evt), 0);
  }, [isOpen, isHydrated]);

  // Listen for toggle event from TopBar
  useEffect(() => {
    if (!isHydrated) return;
    const handleToggle = () => {
      setIsOpen(prev => {
        const newState = !prev;
        // defer dispatch to avoid setState-in-render errors
        const evt = new CustomEvent('sidebarState', { detail: newState });
        setTimeout(() => window.dispatchEvent(evt), 0);
        return newState;
      });
    };
    window.addEventListener('toggleSidebar', handleToggle);
    return () => window.removeEventListener('toggleSidebar', handleToggle);
  }, [isHydrated]);

  const toggleSidebar = () => {
    if (!isHydrated) return;
    setIsOpen((prev) => {
      const newState = !prev;
      if (!isMobile) {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(!newState));
      }
      // defer dispatch to avoid conflicts
      const evt = new CustomEvent('sidebarState', { detail: newState });
      setTimeout(() => window.dispatchEvent(evt), 0);
      return newState;
    });
  };

  const closeSidebar = () => {
    if (!isHydrated || !isMobile) return;
    setIsOpen(false);
    window.dispatchEvent(new CustomEvent('sidebarState', { detail: false }));
  };

  const allNavItems = [
    {
      href: '/dashboard',
      icon: HomeIcon,
      label: 'Dashboard',
      description: 'Your learning overview'
    },
    {
      href: '/browse',
      icon: SearchIcon,
      label: 'Browse',
      description: 'Browse and search courses'
    },
    {
      href: '/teachers',
      icon: PersonIcon,
      label: 'Teachers',
      description: 'Meet our educators'
    },
    {
      href: '/profile',
      icon: SettingsAccessibilityIcon,
      label: 'Profile',
      description: 'Manage your account'
    },
    {
      href: '/watchHistory',
      icon: DvrSharpIcon,
      label: 'Watch History',
      description: 'Recently viewed content'
    }
  ];
  const navItems = isGuest ? allNavItems.filter((item) => !SIGNED_IN_ONLY.has(item.href)) : allNavItems;

  const isActiveLink = (href) => {
    return pathname === href;
  };

  return (
    <>
      {/* Mobile overlay */}
      {isMobile && isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden transition-opacity duration-300"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 z-50 h-full bg-primary-800 text-white
        transition-all duration-300 ease-in-out
        ${isOpen ? 'w-64' : 'w-16'}
        ${isMobile && !isOpen ? '-translate-x-full' : 'translate-x-0'}
        lg:translate-x-0
        shadow-xl border-r border-primary-700
      `}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-primary-700">
          <button
            onClick={toggleSidebar}
            className={`
              flex items-center justify-center w-10 h-10 lg:w-8 lg:h-8 rounded-lg
              hover:bg-primary-700 bg-primary-800 text-white focus:outline-none
              transition-colors duration-200 border border-primary-600
              ${!isOpen ? 'mx-auto' : 'ml-auto mx-2 lg:mx-0'}
            `}
            aria-label={isOpen ? 'Close sidebar' : 'Open sidebar'}
            title={isOpen ? 'Close Menu' : 'Open Menu'}
          >
            {isOpen ? (
              <ChevronLeftRounded className="w-6 h-6" />
            ) : (
              <ChevronRightRounded className="w-6 h-6" />
            )}
          </button>
          
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isActiveLink(item.href);
              
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={closeSidebar}
                    className={`
                      flex items-center p-3 rounded-lg group
                      transition-all duration-200 ease-in-out
                      ${isActive 
                        ? 'bg-primary-700 text-white shadow-lg' 
                        : 'text-primary-200 hover:bg-primary-700 hover:text-white'
                      }
                      ${!isOpen ? 'justify-center' : ''}
                    `}
                    title={!isOpen ? item.label : undefined}
                  >
                    <Icon className={`
                      w-5 h-5 flex-shrink-0
                      ${isActive ? 'text-white' : 'text-primary-300 group-hover:text-white'}
                      transition-colors duration-200
                    `} />
                    
                    {isOpen && (
                      <div className="ml-3 opacity-0 animate-[fadeIn_0.5s_ease-in-out_forwards]">
                        <div className="font-medium text-sm">{item.label}</div>
                        <div className="text-xs text-primary-300 group-hover:text-primary-200">
                          {item.description}
                        </div>
                      </div>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        {isOpen && (
          <div className="p-4 border-t border-solid border-primary-700 opacity-0 animate-[fadeIn_0.5s_ease-in-out_forwards]">
            {isGuest ? (
            <SignInLink
              onClick={closeSidebar}
              className="w-full flex items-center p-3 rounded-lg text-primary-200 hover:bg-primary-700 hover:text-white transition-all duration-200 group mb-3"
            >
              <LoginRounded className="w-5 h-5 flex-shrink-0 text-primary-300 group-hover:text-white transition-colors duration-200" />
              <div className="ml-3">
                <div className="font-medium text-sm">Sign in</div>
              </div>
            </SignInLink>
            ) : (
            <button
              onClick={async () => {
                const logoutToast = toast.loading('Logging out...', { id: 'logout' });
                try {
                  endVisit();
                  await fetch('/api/logout', { method: 'POST' });
                  toast.success('Logged out successfully', { id: 'logout' });
                  router.push('/login');
                } catch (error) {
                  toast.error('Logout failed', { id: 'logout' });
                }
              }}
              className="w-full flex items-center p-3 rounded-lg text-primary-200 hover:bg-red-600/20 hover:text-red-300 transition-all duration-200 group mb-3"
            >
              <LogoutRounded className="w-5 h-5 flex-shrink-0 text-primary-300 group-hover:text-red-300 transition-colors duration-200" />
              <div className="ml-3">
                <div className="font-medium text-sm">Log Out</div>
              </div>
            </button>
            )}
            <div className="text-xs text-primary-300 text-center">
              <p>&copy; {new Date().getFullYear()} Thapar University</p>
              <p className="mt-1">Educational Platform</p>
            </div>
          </div>
        )}
        {!isOpen && (
          <div className="p-2 border-t border-solid border-primary-700">
            {isGuest ? (
            <SignInLink
              onClick={closeSidebar}
              className="w-full flex items-center justify-center p-3 rounded-lg text-primary-200 hover:bg-primary-700 hover:text-white transition-all duration-200"
              title="Sign in"
            >
              <LoginRounded className="w-5 h-5" />
            </SignInLink>
            ) : (
            <button
              onClick={async () => {
                const logoutToast = toast.loading('Logging out...', { id: 'logout' });
                try {
                  endVisit();
                  await fetch('/api/logout', { method: 'POST' });
                  toast.success('Logged out successfully', { id: 'logout' });
                  router.push('/login');
                } catch (error) {
                  toast.error('Logout failed', { id: 'logout' });
                }
              }}
              className="w-full flex items-center justify-center p-3 rounded-lg text-primary-200 hover:bg-red-600/20 hover:text-red-300 transition-all duration-200"
              title="Log Out"
            >
              <LogoutRounded className="w-5 h-5" />
            </button>
            )}
          </div>
        )}
      </aside>

      {/* Spacer for main content */}
      <div className={`
        ${isOpen ? 'lg:w-64' : 'lg:w-16'} 
        ${isMobile ? 'w-0' : 'w-16'}
        flex-shrink-0 transition-all duration-300
      `} />
    </>
  );
};

export default SideBar;

