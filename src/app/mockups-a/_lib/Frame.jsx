// A stand-in for a lecture's first video frame (the real app shows the YouTube
// thumbnail). Drawn as SVG in the recording styles a university channel actually
// has: a slide deck, an editor screen recording, a terminal and a board.
// Video content does not change with the app theme.

const W = 320;
const H = 180;
const SANS = "Inter Variable, Inter, system-ui, sans-serif";
const MONO = "DejaVu Sans Mono, Menlo, Consolas, monospace";
const CHALK = "Georgia, DejaVu Serif, serif";

function Slide({ course, lecture, frame }) {
  const tint = course.tint || "#3d4b5c";
  const long = lecture.title.length > 26;
  return (
    <>
      <rect width={W} height={H} fill="#fbfbf9" />
      <rect width={W} height="4" fill={tint} />
      <text x="20" y="24" fontFamily={SANS} fontSize="7.5" fill="#6f6f6f">
        {course.code} · {lecture.chapter.name}
      </text>
      <text x="20" y={long ? 54 : 56} fontFamily={SANS} fontSize={long ? 15 : 18} fontWeight="600" fill="#161616" letterSpacing="-0.2">
        {lecture.title}
      </text>
      <rect x="20" y="66" width="28" height="2" fill={tint} />
      {frame.bullets.map((b, i) => (
        <g key={b}>
          <rect x="21" y={88 + i * 21} width="4" height="4" fill={tint} />
          <text x="32" y={93 + i * 21} fontFamily={SANS} fontSize="10" fill="#2b2b2b">
            {b}
          </text>
        </g>
      ))}
      <text x="300" y="24" textAnchor="end" fontFamily={SANS} fontSize="7.5" fill="#9a9a9a">
        Lecture {lecture.key}
      </text>
    </>
  );
}

const KW = /\b(let|const|for|if|else|return|function|typeof|true|false)\b/;
function codeTokens(line) {
  if (/^\s*\/\//.test(line)) return [{ t: line, c: "#6a9955" }];
  const parts = line.split(/("[^"]*"|\/\/.*$|\b\d+\b|\b(?:let|const|for|if|else|return|function|typeof|true|false)\b)/);
  return parts.filter(Boolean).map((t) => {
    if (t.startsWith('"')) return { t, c: "#ce9178" };
    if (t.startsWith("//")) return { t, c: "#6a9955" };
    if (/^\d+$/.test(t)) return { t, c: "#b5cea8" };
    if (KW.test(t)) return { t, c: "#569cd6" };
    return { t, c: "#d4d4d4" };
  });
}

function Code({ lecture, frame }) {
  const file = lecture.title.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "").slice(0, 18) + ".js";
  return (
    <>
      <rect width={W} height={H} fill="#1e1e1e" />
      <rect width={W} height="18" fill="#252526" />
      <rect width="92" height="18" fill="#1e1e1e" />
      <text x="10" y="12" fontFamily={SANS} fontSize="7" fill="#cccccc">
        {file}
      </text>
      {frame.lines.map((line, i) => (
        <g key={i}>
          <text x="20" y={38 + i * 14} textAnchor="end" fontFamily={MONO} fontSize="8" fill="#6e7681">
            {i + 1}
          </text>
          <text x="30" y={38 + i * 14} fontFamily={MONO} fontSize="8.5" xmlSpace="preserve">
            {codeTokens(line).map((tok, j) => (
              <tspan key={j} fill={tok.c}>
                {tok.t}
              </tspan>
            ))}
          </text>
        </g>
      ))}
    </>
  );
}

function Terminal({ frame }) {
  return (
    <>
      <rect width={W} height={H} fill="#171717" />
      <rect width={W} height="16" fill="#2a2a2a" />
      <text x={W / 2} y="11" textAnchor="middle" fontFamily={SANS} fontSize="7" fill="#bdbdbd">
        student@os-lab: ~/demos
      </text>
      {frame.lines.map((line, i) => (
        <text key={i} x="14" y={36 + i * 15} fontFamily={MONO} fontSize="8.5" xmlSpace="preserve" fill="#e4e4e4">
          {line.startsWith("$") ? (
            <>
              <tspan fill="#7fd18b">$</tspan>
              {line.slice(1)}
            </>
          ) : (
            line
          )}
        </text>
      ))}
      <rect x="22" y={36 + frame.lines.length * 15 - 8} width="5" height="9" fill="#e4e4e4" />
    </>
  );
}

const chalk = { stroke: "#e9e7df", strokeWidth: 1.4, fill: "none" };
function Node({ x, y, v }) {
  return (
    <g>
      <circle cx={x} cy={y} r="10" {...chalk} />
      <text x={x} y={y + 4} textAnchor="middle" fontFamily={CHALK} fontSize="10" fill="#e9e7df">
        {v}
      </text>
    </g>
  );
}

function Drawing({ kind }) {
  if (kind === "tree" || kind === "bst") {
    const v = kind === "bst" ? [50, 30, 70, 20, 40, 60, 80] : ["A", "B", "C", "D", "E", "F", "G"];
    const p = [[230, 70], [196, 104], [264, 104], [178, 140], [214, 140], [246, 140], [282, 140]];
    const edges = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
    return (
      <g>
        {edges.map(([a, b]) => (
          <line key={`${a}${b}`} x1={p[a][0]} y1={p[a][1] + 10} x2={p[b][0]} y2={p[b][1] - 10} {...chalk} />
        ))}
        {p.map(([x, y], i) => (
          <Node key={i} x={x} y={y} v={v[i]} />
        ))}
      </g>
    );
  }
  if (kind === "list") {
    return (
      <g>
        {[12, 7, 31].map((v, i) => (
          <g key={v}>
            <rect x={150 + i * 52} y="110" width="34" height="20" {...chalk} />
            <line x1={174 + i * 52} y1="110" x2={174 + i * 52} y2="130" {...chalk} />
            <text x={162 + i * 52} y="124" textAnchor="middle" fontFamily={CHALK} fontSize="10" fill="#e9e7df">
              {v}
            </text>
            <line x1={180 + i * 52} y1="120" x2={200 + i * 52} y2="120" {...chalk} />
          </g>
        ))}
        <text x="306" y="124" fontFamily={CHALK} fontSize="10" fill="#e9e7df">∅</text>
      </g>
    );
  }
  if (kind === "array") {
    return (
      <g>
        {[4, 9, 2, 7, 5, 1].map((v, i) => (
          <g key={i}>
            <rect x={130 + i * 28} y="108" width="28" height="24" {...chalk} />
            <text x={144 + i * 28} y="124" textAnchor="middle" fontFamily={CHALK} fontSize="11" fill="#e9e7df">{v}</text>
            <text x={144 + i * 28} y="146" textAnchor="middle" fontFamily={CHALK} fontSize="8" fill="#bdbab0">{i}</text>
          </g>
        ))}
      </g>
    );
  }
  if (kind === "stack") {
    return (
      <g>
        {["c", "b", "a"].map((v, i) => (
          <g key={v}>
            <rect x="236" y={78 + i * 24} width="44" height="24" {...chalk} />
            <text x="258" y={94 + i * 24} textAnchor="middle" fontFamily={CHALK} fontSize="11" fill="#e9e7df">{v}</text>
          </g>
        ))}
        <text x="290" y="94" fontFamily={CHALK} fontSize="9" fill="#e9e7df">← top</text>
      </g>
    );
  }
  return null;
}

function Board({ frame }) {
  const textOnly = frame.drawing === "text";
  return (
    <>
      <rect width={W} height={H} fill="#2f3d36" />
      <rect width={W} height={H} fill="url(#a-board-shade)" />
      {frame.lines.map((line, i) => (
        <text
          key={i}
          x="22"
          y={textOnly ? 74 + i * 36 : 40 + i * 22}
          fontFamily={CHALK}
          fontStyle="italic"
          fontSize={textOnly ? (i === 0 ? 20 : 15) : i === 0 ? 15 : 11}
          fill="#ecebe5"
        >
          {line}
        </text>
      ))}
      <Drawing kind={frame.drawing} />
    </>
  );
}

function Plot({ course, lecture, frame }) {
  const tint = course.tint || "#3d4b5c";
  const x0 = 40;
  const y0 = 120;
  let path = "";
  if (frame.wave === "sine" || frame.wave === "samples") {
    for (let x = 0; x <= 240; x += 4) path += `${x === 0 ? "M" : "L"}${x0 + x},${(y0 - Math.sin(x / 19) * 30).toFixed(1)}`;
  } else {
    path = `M${x0},${y0} L${x0 + 60},${y0} L${x0 + 60},${y0 - 40} L${x0 + 120},${y0 - 40} L${x0 + 120},${y0} L${x0 + 240},${y0}`;
  }
  return (
    <>
      <rect width={W} height={H} fill="#fbfbf9" />
      <rect width={W} height="4" fill={tint} />
      <text x="20" y="24" fontFamily={SANS} fontSize="7.5" fill="#6f6f6f">
        {course.code} · {lecture.chapter.name}
      </text>
      <text x="20" y="48" fontFamily={SANS} fontSize="17" fontWeight="600" fill="#161616">
        {frame.title}
      </text>
      <line x1={x0} y1={y0} x2={x0 + 250} y2={y0} stroke="#8a8a8a" strokeWidth="0.8" />
      <line x1={x0} y1="72" x2={x0} y2="160" stroke="#8a8a8a" strokeWidth="0.8" />
      <text x={x0 + 252} y={y0 + 3} fontFamily={SANS} fontSize="7" fill="#6f6f6f">t</text>
      {frame.wave === "samples" ? (
        <g>
          <path d={path} stroke="#b9b9b9" strokeWidth="0.8" fill="none" strokeDasharray="2 2" />
          {Array.from({ length: 13 }, (_, i) => {
            const x = i * 20;
            const y = y0 - Math.sin(x / 19) * 30;
            return (
              <g key={i}>
                <line x1={x0 + x} y1={y0} x2={x0 + x} y2={y} stroke={tint} strokeWidth="1.2" />
                <circle cx={x0 + x} cy={y} r="2.2" fill={tint} />
              </g>
            );
          })}
        </g>
      ) : (
        <path d={path} stroke={tint} strokeWidth="1.6" fill="none" />
      )}
      <text x="300" y="24" textAnchor="end" fontFamily={SANS} fontSize="7.5" fill="#9a9a9a">
        Lecture {lecture.key}
      </text>
    </>
  );
}

export default function Frame({ course, lecture }) {
  const frame = lecture.frame || { kind: "slide", bullets: [] };
  let body;
  if (frame.kind === "code") body = <Code lecture={lecture} frame={frame} />;
  else if (frame.kind === "terminal") body = <Terminal frame={frame} />;
  else if (frame.kind === "board") body = <Board frame={frame} />;
  else if (frame.kind === "plot") body = <Plot course={course} lecture={lecture} frame={frame} />;
  else body = <Slide course={course} lecture={lecture} frame={frame} />;
  return (
    <svg className="a-frame" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="a-board-shade" cx="50%" cy="40%" r="75%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </radialGradient>
      </defs>
      {body}
    </svg>
  );
}
