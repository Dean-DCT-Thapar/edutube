// A stand-in for an image an admin uploads as a course thumbnail: a photo of a
// whiteboard with an ER diagram, drawn at 1200 × 900 (4:3, like a phone photo).
// `crop` ({x, y, w}) shows only that 16:9 part, as the saved thumbnail would.

export const PHOTO_W = 1200;
export const PHOTO_H = 900;

const BLUE = "#23408e";
const RED = "#b3261e";

function Entity({ x, y, label }) {
  return (
    <g>
      <rect x={x} y={y} width="230" height="92" fill="none" stroke={BLUE} strokeWidth="5" rx="3" />
      <text x={x + 115} y={y + 58} textAnchor="middle" fontSize="40" fill={BLUE} fontWeight="500">
        {label}
      </text>
    </g>
  );
}

function Attr({ cx, cy, label, keyAttr }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx="92" ry="36" fill="none" stroke={BLUE} strokeWidth="4" />
      <text x={cx} y={cy + 10} textAnchor="middle" fontSize="28" fill={BLUE}>
        {label}
      </text>
      {keyAttr && <line x1={cx - 52} y1={cy + 18} x2={cx + 52} y2={cy + 18} stroke={RED} strokeWidth="4" />}
    </g>
  );
}

export default function Photo({ crop }) {
  const vb = crop ? `${crop.x} ${crop.y} ${crop.w} ${(crop.w * 9) / 16}` : `0 0 ${PHOTO_W} ${PHOTO_H}`;
  return (
    <svg
      viewBox={vb}
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      style={{ display: "block", fontFamily: "'Inter Variable', Inter, sans-serif" }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ph-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d8d2c7" />
          <stop offset="1" stopColor="#bfb8ad" />
        </linearGradient>
        <linearGradient id="ph-board" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f7f8f5" />
          <stop offset="0.6" stopColor="#eef0ec" />
          <stop offset="1" stopColor="#e4e6e2" />
        </linearGradient>
      </defs>
      <rect width={PHOTO_W} height={PHOTO_H} fill="url(#ph-wall)" />
      <rect x="96" y="132" width="1020" height="640" fill="#000" opacity="0.08" />
      <rect x="84" y="118" width="1032" height="648" fill="#a3a6a8" />
      <rect x="94" y="128" width="1012" height="628" fill="url(#ph-board)" />
      <rect x="140" y="766" width="920" height="20" fill="#8f9294" />
      <rect x="760" y="756" width="110" height="14" rx="4" fill="#1d3a8a" />
      <rect x="858" y="758" width="20" height="10" rx="2" fill="#e9e9e9" />

      <text x="150" y="200" fontSize="38" fill={BLUE} fontWeight="600">
        ER: who takes which course
      </text>
      <line x1="150" y1="214" x2="590" y2="214" stroke={BLUE} strokeWidth="3" />

      <Entity x={160} y={380} label="Student" />
      <Entity x={810} y={380} label="Course" />
      <polygon points="600,350 700,426 600,502 500,426" fill="none" stroke={BLUE} strokeWidth="5" />
      <text x="600" y="437" textAnchor="middle" fontSize="30" fill={BLUE}>
        Enrols
      </text>
      <line x1="390" y1="426" x2="500" y2="426" stroke={BLUE} strokeWidth="4" />
      <line x1="700" y1="426" x2="810" y2="426" stroke={BLUE} strokeWidth="4" />
      <text x="440" y="410" fontSize="30" fill={RED} fontWeight="600">
        N
      </text>
      <text x="748" y="410" fontSize="30" fill={RED} fontWeight="600">
        M
      </text>

      <Attr cx={210} cy={300} label="roll_no" keyAttr />
      <line x1="232" y1="336" x2="250" y2="380" stroke={BLUE} strokeWidth="3" />
      <Attr cx={240} cy={590} label="name" />
      <line x1="250" y1="554" x2="270" y2="472" stroke={BLUE} strokeWidth="3" />
      <Attr cx={980} cy={300} label="code" keyAttr />
      <line x1="960" y1="336" x2="935" y2="380" stroke={BLUE} strokeWidth="3" />
      <Attr cx={950} cy={590} label="title" />
      <line x1="940" y1="554" x2="925" y2="472" stroke={BLUE} strokeWidth="3" />
      <Attr cx={600} cy={620} label="grade" />
      <line x1="600" y1="584" x2="600" y2="502" stroke={BLUE} strokeWidth="3" />
    </svg>
  );
}
