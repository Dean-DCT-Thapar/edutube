// Redirect targets that come from the URL (e.g. ?returnTo=) must stay on this site.

const BASE = 'http://same-origin.invalid';

/**
 * Returns `value` as a same-origin relative path ("/path?query#hash"), or null if it could
 * leave the site. Rejects absolute URLs, protocol-relative "//host", backslashes (browsers
 * treat "/\host" like "//host") and control characters (browsers strip tabs and newlines,
 * so "/\t/host" would become "//host").
 * @param {unknown} value
 * @returns {string|null}
 */
export function safeInternalPath(value) {
    if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
        return null;
    }
    if (/[\\\u0000-\u001f\u007f]/.test(value)) {
        return null;
    }
    try {
        const url = new URL(value, BASE);
        if (url.origin !== BASE) return null;
        return url.pathname + url.search + url.hash;
    } catch {
        return null;
    }
}
