"use client";
// Hand-drawn SVG charts for the analytics mockups (no chart library).
// One series per chart, so no legends; the sequential scale is one hue (the
// primary ink) mixed into the surface, which flips correctly in dark mode.
import { useCallback, useRef, useState } from "react";
import TrendingUpRounded from "@mui/icons-material/TrendingUpRounded";
import TrendingDownRounded from "@mui/icons-material/TrendingDownRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import WarningAmberRounded from "@mui/icons-material/WarningAmberRounded";
import ErrorOutlineRounded from "@mui/icons-material/ErrorOutlineRounded";

// Width of the chart box, kept current with a ResizeObserver. A callback ref, so it
// also works when the box mounts after the component (e.g. after a Suspense reveal).
function useWidth() {
  const [w, setW] = useState(0);
  const ro = useRef(null);
  const ref = useCallback((node) => {
    ro.current?.disconnect();
    if (!node) return;
    setW(Math.floor(node.getBoundingClientRect().width));
    ro.current = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.current.observe(node);
  }, []);
  return [ref, w];
}

const nice = (n) => n.toLocaleString("en-IN");

/* ---------------------------------------------------------------- KPI strip */

export function KpiStrip({ items, vs }) {
  return (
    <div className="mk-card grid grid-cols-2 divide-[--line] overflow-hidden sm:grid-cols-3 lg:flex lg:divide-x">
      {items.map((k, i) => (
        <div key={k.label} className={`min-w-0 flex-1 p-4 sm:p-5 ${i === items.length - 1 && items.length % 2 ? "col-span-2 sm:col-span-1" : ""}`}>
          <p className="truncate text-sm text-[--ink-2]">{k.label}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums sm:text-[28px]">{k.value}</p>
          {k.delta != null ? (
            <p className={`mt-1 flex min-w-0 items-center gap-1 whitespace-nowrap text-xs font-medium ${k.delta >= 0 ? "text-[--ok]" : "text-[--red]"}`}>
              {k.delta >= 0 ? <TrendingUpRounded sx={{ fontSize: 16 }} /> : <TrendingDownRounded sx={{ fontSize: 16 }} />}
              {k.delta >= 0 ? "+" : ""}{k.delta}%<span className="truncate font-normal text-[--ink-3]" title={vs.trim()}>{vs}</span>
            </p>
          ) : <p className="mt-1 text-xs text-[--ink-3]">{k.note ?? "No earlier semester to compare"}</p>}
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- heatmap */

const STEPS = [6, 24, 44, 68, 100];
const heat = (step) => `color-mix(in oklab, var(--pri-ink) ${STEPS[step]}%, var(--surface-2))`;

export function Heatmap({ rows }) {
  const max = Math.max(...rows.flatMap((r) => r.hours));
  const [hover, setHover] = useState(null);
  const step = (v) => Math.min(4, Math.floor((v / (max + 1)) * 5));
  const label = (h) => (h === 0 ? "12a" : h < 12 ? `${h}a` : h === 12 ? "12p" : `${h - 12}p`);
  return (
    <div>
      <div className="mk-no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="relative min-w-[300px]" onMouseLeave={() => setHover(null)}>
          <div className="grid grid-cols-[36px_repeat(24,minmax(0,1fr))] gap-[2px]">
            {rows.map((r, di) => (
              <div key={r.day} className="contents">
                <span className="flex items-center text-xs text-[--ink-3]">{r.day}</span>
                {r.hours.map((v, h) => (
                  <span key={h} onMouseEnter={() => setHover({ di, h, v })} className="h-6 rounded-[3px] sm:h-7"
                    style={{ background: heat(step(v)), outline: hover && hover.di === di && hover.h === h ? "2px solid var(--ink)" : "none" }} />
                ))}
              </div>
            ))}
            <span />
            {Array.from({ length: 24 }, (_, h) => <span key={h} className="pt-1 text-center text-[10px] text-[--ink-3]">{h % 3 === 0 ? label(h) : ""}</span>)}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[--ink-3]">
        <p className="min-h-[1rem] text-[--ink-2]" aria-live="polite">
          {hover ? <><b className="font-semibold text-[--ink]">{rows[hover.di].day} {label(hover.h)}–{label((hover.h + 1) % 24)}</b> · {nice(hover.v)} minutes watched</> : "Hover a cell to see minutes watched."}
        </p>
        <span className="flex items-center gap-1.5">Less{STEPS.map((_, i) => <span key={i} className="h-3 w-4 rounded-sm" style={{ background: heat(i) }} />)}More</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- line chart */

// data: [{ v, band?, dashed? }]. Bands (e.g. exam weeks) are shaded behind the line;
// `dashed` points (estimated from watch history) draw as a dashed segment.
export function LineChart({ data, height = 220, xLabel = (i) => i, yFmt = nice, bandLabel = "Exam weeks", area = false, yMax }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { l: 44, r: 12, t: 12, b: 26 };
  const max = yMax || Math.ceil((Math.max(...data.map((d) => d.v)) * 1.1) / 100) * 100 || 1;
  const iw = Math.max(w - pad.l - pad.r, 10), ih = height - pad.t - pad.b;
  const x = (i) => pad.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v) => pad.t + ih - (v / max) * ih;
  const path = (pts) => pts.map((d, k) => `${k ? "L" : "M"}${x(d.i).toFixed(1)},${y(d.v).toFixed(1)}`).join("");
  const pts = data.map((d, i) => ({ ...d, i }));
  const solid = pts.filter((d) => !d.dashed);
  const dashed = pts.filter((d, k) => d.dashed || (pts[k - 1]?.dashed && !d.dashed));
  const bands = [];
  pts.forEach((d) => { if (d.band) { const last = bands[bands.length - 1]; if (last && last.to === d.i - 1) last.to = d.i; else bands.push({ from: d.i, to: d.i }); } });
  const ticks = [0, 0.5, 1].map((f) => Math.round(max * f));
  const xt = [0, Math.round((data.length - 1) / 2), data.length - 1];
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - pad.l) / iw) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  };
  return (
    <div ref={ref} className="relative" style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label="Line chart">
          {bands.map((b) => (
            <g key={b.from}>
              <rect x={x(b.from) - 2} y={pad.t} width={Math.max(x(b.to) - x(b.from) + 4, 6)} height={ih} fill="var(--surface-2)" />
              <text x={x(b.from) + 4} y={pad.t + 12} fontSize="11" fill="var(--ink-3)">{bandLabel}</text>
            </g>
          ))}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeDasharray={t ? "2 4" : undefined} />
              <text x={pad.l - 8} y={y(t) + 4} fontSize="11" textAnchor="end" fill="var(--ink-3)">{yFmt(t)}</text>
            </g>
          ))}
          {xt.map((i) => <text key={i} x={x(i)} y={height - 6} fontSize="11" textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fill="var(--ink-3)">{xLabel(i)}</text>)}
          {area && <path d={`${path(pts)}L${x(pts.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="color-mix(in oklab, var(--pri-ink) 14%, transparent)" />}
          {dashed.length > 1 && <path d={path(dashed)} fill="none" stroke="var(--pri-ink)" strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" />}
          <path d={path(solid)} fill="none" stroke="var(--pri-ink)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {hover != null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="var(--ink-3)" strokeWidth="1" />
              <circle cx={x(hover)} cy={y(data[hover].v)} r="5" fill="var(--pri-ink)" stroke="var(--surface)" strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {hover != null && w > 0 && (
        <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-[--line] bg-[--surface] px-2.5 py-1.5 text-xs shadow-lg"
          style={{ left: Math.min(Math.max(x(hover) - 70, 0), w - 150), width: 150 }}>
          <p className="text-[--ink-3]">{xLabel(hover)}{data[hover].band ? ` · ${bandLabel.toLowerCase()}` : ""}</p>
          <p className="font-semibold tabular-nums">{yFmt(data[hover].v)}</p>
          {data[hover].dashed && <p className="text-[--ink-3]">Estimated from watch history</p>}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- bars */

export function Bars({ data, height = 140, xLabel = (i) => i, yFmt = nice, unit = "" }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { l: 36, r: 4, t: 8, b: 22 };
  const max = Math.max(...data.map((d) => d.v), 1);
  const iw = Math.max(w - pad.l - pad.r, 10), ih = height - pad.t - pad.b;
  const slot = iw / data.length, bw = Math.max(slot - 2, 2);
  return (
    <div ref={ref} className="relative" style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label="Bar chart" onMouseLeave={() => setHover(null)}>
          {[0, max].map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={w - pad.r} y1={pad.t + ih - (t / max) * ih} y2={pad.t + ih - (t / max) * ih} stroke="var(--line)" strokeDasharray={t ? "2 4" : undefined} />
              <text x={pad.l - 6} y={pad.t + ih - (t / max) * ih + 4} fontSize="11" textAnchor="end" fill="var(--ink-3)">{yFmt(t)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const h = (d.v / max) * ih;
            const x = pad.l + i * slot + 1;
            return (
              <g key={i} onMouseEnter={() => setHover(i)}>
                <rect x={pad.l + i * slot} y={pad.t} width={slot} height={ih} fill="transparent" />
                {d.v > 0 && <path d={`M${x},${pad.t + ih} v${-Math.max(h - 3, 0)} q0,-3 3,-3 h${bw - 6} q3,0 3,3 v${Math.max(h - 3, 0)} z`}
                  fill={d.backfilled ? "color-mix(in oklab, var(--pri-ink) 45%, var(--surface))" : "var(--pri-ink)"} opacity={hover == null || hover === i ? 1 : 0.55} />}
              </g>
            );
          })}
          {[0, data.length - 1].map((i) => <text key={i} x={pad.l + i * slot + slot / 2} y={height - 5} fontSize="11" textAnchor={i ? "end" : "start"} fill="var(--ink-3)">{xLabel(i)}</text>)}
        </svg>
      )}
      {hover != null && w > 0 && (
        <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-[--line] bg-[--surface] px-2.5 py-1.5 text-xs shadow-lg"
          style={{ left: Math.min(Math.max(pad.l + hover * slot - 60, 0), w - 140), width: 140 }}>
          <p className="text-[--ink-3]">{xLabel(hover)}</p>
          <p className="font-semibold tabular-nums">{yFmt(data[hover].v)}{unit}</p>
          {data[hover].backfilled && <p className="text-[--ink-3]">Estimated from watch history</p>}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- meters and status */

export const toneOf = (pct) => (pct > 85 ? "bad" : pct > 60 ? "warn" : "ok");
const TONE = {
  ok: { c: "var(--ok)", Icon: CheckCircleRounded, word: "OK" },
  warn: { c: "var(--warn)", Icon: WarningAmberRounded, word: "High" },
  bad: { c: "var(--red)", Icon: ErrorOutlineRounded, word: "Critical" },
};

// A usage meter with an icon + word, never colour alone. Amber above 60%, red above 85%.
export function Meter({ label, value, pct }) {
  const t = TONE[toneOf(pct)];
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-[--ink-2]">{label}</span>
        <span className="font-semibold tabular-nums">{value}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[--track]"><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: t.c }} /></div>
      {pct > 60 && <p className="mt-1 flex items-center gap-1 text-xs font-medium" style={{ color: t.c }}><t.Icon sx={{ fontSize: 14 }} />{t.word}: {pct}% of the limit</p>}
    </div>
  );
}

export function StatusChip({ tone = "ok", children }) {
  const t = TONE[tone];
  return (
    <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold" style={{ color: t.c, background: `color-mix(in oklab, ${t.c} 14%, transparent)` }}>
      <t.Icon sx={{ fontSize: 14 }} />{children}
    </span>
  );
}

export function Estimated() {
  return <span className="inline-flex items-center gap-1.5 text-xs text-[--ink-3]"><svg width="18" height="4" aria-hidden><line x1="0" x2="18" y1="2" y2="2" stroke="var(--pri-ink)" strokeWidth="2" strokeDasharray="4 3" /></svg>Estimated from watch history</span>;
}
