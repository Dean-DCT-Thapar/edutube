// The search shortcuts. Pure helpers, tested in test/adminSearch.test.mjs.

/** True when a key press goes into a field, so it must not be taken as a shortcut. */
export function isTyping(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!target.isContentEditable;
}

/** "/" outside a field. */
export function isSlash(event) {
    return event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isTyping(event.target);
}

/** Ctrl+K or Cmd+K, anywhere (in a field too: it types nothing). */
export function isCommandK(event) {
    return !!(event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key?.toLowerCase() === 'k';
}
