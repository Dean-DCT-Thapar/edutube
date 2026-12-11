"use client";

// Avatars rendered locally with DiceBear 9 (no network). A user's avatar is only
// { style, seed }; the SVG is rendered on demand and cached.
//
// Styles: initials, lorelei, notionists (artwork CC0; code MIT).
// New accounts default to notionists with neutral features (no beard, no gesture,
// hair that reads either way). Shuffle in the picker shows the full range.

import { createAvatar } from "@dicebear/core";
import * as initials from "@dicebear/initials";
import * as lorelei from "@dicebear/lorelei";
import * as notionists from "@dicebear/notionists";

export const STYLES = [
  { id: "initials", label: "Initials" },
  { id: "lorelei", label: "Lorelei" },
  { id: "notionists", label: "Notionists" },
];

// Tints from the EduTube palette (reference board, section 6).
export const TINTS = ["dfe6f0", "ece9e3", "e3e8e4", "efe3e1"];

// Notionists hair that reads either way: curly, wavy and mid-length cuts plus the cap.
const NEUTRAL_HAIR = [
  "hat", "variant01", "variant03", "variant04", "variant09", "variant11", "variant17",
  "variant20", "variant22", "variant24", "variant29", "variant30", "variant33", "variant40", "variant43",
];
// Mouths without tongues or teeth showing.
const NEUTRAL_LIPS = notionists.schema.properties.lips.items.enum.filter(
  (v) => !["variant07", "variant10", "variant11", "variant15"].includes(v),
);

// Initials: the letters come from the name; a "seed" picks one of these colourings.
const INITIALS_LOOKS = [
  { bg: "dfe6f0", fg: "102c57" },
  { bg: "ece9e3", fg: "4a4237" },
  { bg: "e3e8e4", fg: "2f4a3a" },
  { bg: "efe3e1", fg: "6b2b22" },
  { bg: "102c57", fg: "f1f1f1" },
  { bg: "3d4b5c", fg: "f1f1f1" },
  { bg: "5c4a3d", fg: "f1f1f1" },
  { bg: "2f4a3a", fg: "f1f1f1" },
];

const cache = new Map();

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * SVG markup for an avatar.
 * @param {{style: string, seed: string, neutral?: boolean}} avatar
 * @param {string} name  used by the initials style
 */
export function avatarSvg({ style, seed, neutral = false, look: lookIndex }, name = "") {
  const key = `${style}|${seed}|${neutral}|${lookIndex}|${name}`;
  if (cache.has(key)) return cache.get(key);
  let svg;
  if (style === "initials") {
    const look = INITIALS_LOOKS[(lookIndex ?? hash(seed)) % INITIALS_LOOKS.length];
    svg = createAvatar(initials, {
      seed: name || seed,
      backgroundColor: [look.bg],
      textColor: [look.fg],
      fontFamily: ["Inter Variable", "Inter", "system-ui", "sans-serif"],
      fontWeight: 600,
      fontSize: 40,
    }).toString();
  } else if (style === "lorelei") {
    svg = createAvatar(lorelei, { seed, backgroundColor: TINTS }).toString();
  } else {
    svg = createAvatar(notionists, {
      seed,
      backgroundColor: TINTS,
      ...(neutral
        ? { beardProbability: 0, gestureProbability: 0, hair: NEUTRAL_HAIR, lips: NEUTRAL_LIPS }
        : {}),
    }).toString();
  }
  cache.set(key, svg);
  return svg;
}

/** Eight options for the picker: deterministic per (style, round) so the server and browser agree. */
export function avatarOptions(style, round, base) {
  return Array.from({ length: 8 }, (_, i) => ({
    style,
    seed: round === 0 && i === 0 ? base : `${base}~${round}.${i}`,
    // Round 0 shows the neutral defaults; shuffling shows the full range.
    neutral: style === "notionists" && round === 0,
    // Initials only vary by colour: show each of the eight colourways once.
    ...(style === "initials" ? { look: (i + round) % INITIALS_LOOKS.length } : {}),
  }));
}

/**
 * A circular avatar with a 1px ring (GitHub-style), at 24 / 32 / 40 / 96 px.
 * Initials are inlined so they use Inter; the illustrated styles are images.
 */
export function Avatar({ avatar, name = "", size = 32, className = "" }) {
  const svg = avatarSvg(avatar, name);
  const style = { width: size, height: size };
  if (avatar.style === "initials") {
    return (
      <span
        className={`a-avatar ${className}`}
        style={style}
        role="img"
        aria-label={name}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    );
  }
  return (
    <span className={`a-avatar ${className}`} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} alt={name} width={size} height={size} />
    </span>
  );
}
