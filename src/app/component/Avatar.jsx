'use client'
import { initialsOf, letterLook } from './avatarLetters';

const SIZES = [24, 32, 40, 96];

/**
 * A person's avatar: a round letter circle with a 1px ring (styles in shell/shell.css).
 * `version` is for profile photos (FA1): they will render /api/avatars/<userId>?v=<version>,
 * with this letter circle as the fallback.
 */
export default function Avatar({ userId, name, size = 32, version, className = '' }) {
    const px = SIZES.includes(size) ? size : 32;
    const look = letterLook(userId ?? name);
    return (
        <span
            className={`a-avatar ${className}`.trim()}
            style={{ width: px, height: px, background: look.bg, color: look.fg, fontSize: Math.round(px * 0.4) }}
            data-avatar-version={version ?? undefined}
            role="img"
            aria-label={name || 'Avatar'}
        >
            <span aria-hidden="true">{initialsOf(name)}</span>
        </span>
    );
}
