// The shell's remembered state (theme and sidebar), kept per browser in localStorage.
// Pure helpers so they can be tested without a browser; the inline boot script in
// layout.js applies the same rules before first paint, so there is no flash.

export const THEME_KEY = 'edutube-theme';
export const SIDE_KEY = 'edutube-sidebar';

/** Widths where the layout changes: phone below 768 (drawer), tablet below 1100 (rail). */
export const TABLET_MIN = 768;
export const WIDE_MIN = 1100;
export const WIDE_QUERY = `(min-width: ${WIDE_MIN}px)`;

const THEMES = new Set(['light', 'dark']);
const SIDES = new Set(['full', 'rail']);

function read(storage, key) {
    try {
        return storage?.getItem(key) ?? null;
    } catch {
        return null; // Storage can throw (blocked cookies, private modes).
    }
}

function write(storage, key, value) {
    try {
        storage?.setItem(key, value);
        return true;
    } catch {
        return false;
    }
}

/** The theme the visitor chose with the toggle, or null to follow the system. */
export function readTheme(storage) {
    const value = read(storage, THEME_KEY);
    return THEMES.has(value) ? value : null;
}

export function saveTheme(storage, theme) {
    return THEMES.has(theme) ? write(storage, THEME_KEY, theme) : false;
}

/** The theme on screen: the stored or forced choice if there is one, otherwise the system's. */
export function effectiveTheme(chosen, systemPrefersDark) {
    if (THEMES.has(chosen)) return chosen;
    return systemPrefersDark ? 'dark' : 'light';
}

/** What the toggle switches to from the theme on screen. */
export function nextTheme(current) {
    return current === 'dark' ? 'light' : 'dark';
}

/** 'rail' when the wide-screen sidebar was collapsed to the icon rail, else 'full'. */
export function readSide(storage) {
    return read(storage, SIDE_KEY) === 'rail' ? 'rail' : 'full';
}

export function saveSide(storage, side) {
    return SIDES.has(side) ? write(storage, SIDE_KEY, side) : false;
}

/**
 * The sidebar's "Your courses", remembered for the signed-in person so a page change or
 * reload shows them at once (the list is refreshed from /api/get-user-data each time).
 */
export const COURSES_KEY = 'edutube-shell-courses';

export function readCachedCourses(storage, userId) {
    if (userId === null || userId === undefined) return null;
    try {
        const parsed = JSON.parse(read(storage, COURSES_KEY) ?? 'null');
        if (!parsed || String(parsed.userId) !== String(userId) || !Array.isArray(parsed.courses)) return null;
        return parsed.courses;
    } catch {
        return null;
    }
}

/** Saves the list for this person; with no person (signed out) it forgets the list. */
export function writeCachedCourses(storage, userId, courses) {
    try {
        if (userId === null || userId === undefined) {
            storage?.removeItem(COURSES_KEY);
            return true;
        }
        return write(storage, COURSES_KEY, JSON.stringify({ userId, courses: Array.isArray(courses) ? courses : [] }));
    } catch {
        return false;
    }
}

/** 'phone' (drawer), 'tablet' (always the rail) or 'wide' (full sidebar or the rail, remembered). */
export function layoutFor(width) {
    if (width < TABLET_MIN) return 'phone';
    if (width < WIDE_MIN) return 'tablet';
    return 'wide';
}

/**
 * The script layout.js inlines in <head>. It runs before first paint and sets
 * data-theme (only when the visitor chose one; otherwise CSS follows the system)
 * and data-side on <html>. Kept self-contained: it cannot import anything.
 */
export const BOOT_SCRIPT =
    `(function(){try{var d=document.documentElement,s=window.localStorage,` +
    `t=s.getItem(${JSON.stringify(THEME_KEY)}),r=s.getItem(${JSON.stringify(SIDE_KEY)});` +
    `if(t==='dark'||t==='light')d.setAttribute('data-theme',t);` +
    `d.setAttribute('data-side',r==='rail'?'rail':'full');}catch(e){}})();`;
