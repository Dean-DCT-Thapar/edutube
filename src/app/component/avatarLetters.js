// The letter circle Avatar.jsx draws until profile photos exist (FA1). Pure, so it is unit tested.

/** Up to two letters: the first and last word's first letters ("Asha Verma" -> "AV"). */
export function initialsOf(name) {
    const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    const first = [...words[0]][0] ?? '';
    const last = words.length > 1 ? [...words[words.length - 1]][0] ?? '' : '';
    return (first + last).toUpperCase() || '?';
}

// The EduTube palette: four soft tints with dark letters, four deep tones with light letters.
export const LETTER_LOOKS = [
    { bg: '#dfe6f0', fg: '#102c57' },
    { bg: '#ece9e3', fg: '#4a4237' },
    { bg: '#e3e8e4', fg: '#2f4a3a' },
    { bg: '#efe3e1', fg: '#6b2b22' },
    { bg: '#102c57', fg: '#f1f1f1' },
    { bg: '#3d4b5c', fg: '#f1f1f1' },
    { bg: '#5c4a3d', fg: '#f1f1f1' },
    { bg: '#2f4a3a', fg: '#f1f1f1' },
];

/** The same look for the same person every time (keyed by user id, else name). */
export function letterLook(seed) {
    const s = String(seed ?? '');
    let h = 0;
    for (let i = 0; i < s.length; i += 1) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
    return LETTER_LOOKS[Math.abs(h) % LETTER_LOOKS.length];
}
