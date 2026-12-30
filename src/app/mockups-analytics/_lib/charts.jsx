'use client'
// The charts, drawn by hand in SVG. Each one: values on hover, tap (stays until you tap elsewhere)
// and with the arrow keys once focused; a gap (null) is a gap in the line, never a zero.
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { DASH, axisTicks, num } from './format';
import { WEEKDAYS, WEEKDAYS_SHORT, hourName, hourSpan } from './dates';

/** The width of a box, 0 until it is on screen. */
function useWidth() {
    const ref = useRef(null);
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const box = ref.current;
        if (!box) return undefined;
        const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
        observer.observe(box);
        return () => observer.disconnect();
    }, []);
    return [ref, width];
}

/**
 * A chart's box: focusable, reports where the pointer is, and holds the tooltip.
 * `pick(x, y)` turns a position into an index (or null); `step(index, key)` moves it with the keys.
 */
function Plot({ label, height, width, boxRef, index, setIndex, pick, step, start, tip, children }) {
    const at = (event) => {
        const box = event.currentTarget.getBoundingClientRect();
        setIndex(pick(event.clientX - box.left, event.clientY - box.top));
    };
    // After a tap the value stays; a tap anywhere else puts it away.
    useEffect(() => {
        if (index === null) return undefined;
        const away = (event) => {
            if (!boxRef.current?.contains(event.target)) setIndex(null);
        };
        document.addEventListener('pointerdown', away);
        return () => document.removeEventListener('pointerdown', away);
    }, [index, setIndex, boxRef]);

    return (
        <div
            ref={boxRef}
            className="an-plot"
            style={{ height }}
            tabIndex={0}
            role="group"
            aria-label={`${label}. Use the arrow keys to read the values.`}
            onPointerMove={at}
            onPointerDown={at}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setIndex(null)}
            onFocus={(e) => index === null && e.currentTarget.matches(':focus-visible') && setIndex(start)}
            onBlur={() => setIndex(null)}
            onKeyDown={(e) => {
                if (e.key === 'Escape') setIndex(null);
                const next = step(index ?? start, e.key);
                if (next === null) return;
                e.preventDefault();
                setIndex(next);
            }}
        >
            {width > 0 && (
                <svg width={width} height={height} aria-hidden="true">
                    {children}
                </svg>
            )}
            <div aria-live="polite">{width > 0 && index !== null && tip && <Tip {...tip} within={width} />}</div>
        </div>
    );
}

/** The value box beside the pointer; it stays inside the chart. */
function Tip({ x, y, within, title, rows, note }) {
    const ref = useRef(null);
    const [size, setSize] = useState({ w: 170, h: 60 });
    useEffect(() => {
        const box = ref.current;
        if (box) setSize({ w: box.offsetWidth, h: box.offsetHeight });
    }, [title, rows?.length, note]);
    const left = x + 14 + size.w <= within ? x + 14 : Math.max(0, Math.min(x - 14 - size.w, within - size.w));
    return (
        <div ref={ref} className="an-tip" style={{ left, top: Math.max(-8, y - size.h / 2) }}>
            <div className="an-tip-title">{title}</div>
            {rows.map((r) => (
                <div className="an-tip-row" key={r.label}>
                    {r.color && <i style={{ background: r.color }} />}
                    <b>{r.value}</b>
                    <span>{r.label}</span>
                </div>
            ))}
            {note && <div className="an-tip-note">{note}</div>}
        </div>
    );
}

const arrows = (count) => (i, key) => {
    if (key === 'ArrowLeft') return Math.max(0, i - 1);
    if (key === 'ArrowRight') return Math.min(count - 1, i + 1);
    if (key === 'Home') return 0;
    if (key === 'End') return count - 1;
    return null;
};

/** Which x labels fit: every nth, counted back from the last so the newest day is always named. */
function labelled(count, room, each) {
    const every = Math.max(1, Math.ceil(count / Math.max(1, Math.floor(room / each))));
    return Array.from({ length: count }, (_, i) => i).filter((i) => (count - 1 - i) % every === 0);
}

/** Runs of neighbouring points for which `test` holds, as [first, last]. */
function runs(points, test) {
    const found = [];
    points.forEach((p, i) => {
        if (!test(p)) return;
        const last = found[found.length - 1];
        if (last && last[1] === i - 1) last[1] = i;
        else found.push([i, i]);
    });
    return found;
}

const PAD = { top: 22, right: 8, bottom: 26, left: 40 };

function Axes({ ticks, y, width, left, right, format }) {
    return ticks.map((t) => (
        <g key={t}>
            <line x1={left} x2={width - right} y1={y(t)} y2={y(t)} className={t === 0 ? 'an-base' : 'an-grid'} />
            <text x={left - 8} y={y(t) + 4} textAnchor="end" className="an-axis">{format(t)}</text>
        </g>
    ));
}

/** Grey bands behind the plot (exam weeks), each named once at its top. */
function Bands({ bands, x, half, top, bottom, left, right }) {
    return bands.map((b) => {
        const from = Math.max(left, x(b.from) - half);
        const to = Math.min(right, x(b.to) + half);
        const fits = to - from >= b.label.length * 6.4 + 8;
        return (
            <g key={`${b.label}-${b.from}`}>
                <rect x={from} y={top - 18} width={Math.max(2, to - from)} height={bottom - top + 18} className="an-band" />
                {fits && <text x={from + 6} y={top - 5} className="an-band-name">{b.label}</text>}
            </g>
        );
    });
}

/**
 * Lines over time. `points` in order; `series` = [{ key, label, color, area }]; `soft(p)` marks the
 * estimated stretch, drawn dashed. `bands` = [{ from, to, label }] by index.
 * `index`/`onIndex` share the pointer between charts that stand side by side.
 */
export function LineChart({
    label, points, series, xLabel, xEvery = 60, xAt, tipTitle, tipRows, tipNote, soft, bands = [], height = 240,
    format = num, max: least = 0, limit, ticks: tickCount = 4, left = PAD.left, index: shared, onIndex,
}) {
    const [boxRef, width] = useWidth();
    const [own, setOwn] = useState(null);
    const index = shared === undefined ? own : shared;
    const setIndex = onIndex ?? setOwn;
    const n = points.length;
    const right = width - PAD.right;
    const bottom = height - PAD.bottom;
    const x = (i) => (n > 1 ? left + (i / (n - 1)) * (right - left) : (left + right) / 2);
    const top = Math.max(least, limit ?? 0, ...series.flatMap((s) => points.map((p) => p[s.key] ?? 0)));
    const ticks = axisTicks(top, tickCount);
    const y = (v) => bottom - (v / ticks[ticks.length - 1]) * (bottom - PAD.top);
    const pick = (px) => (width ? Math.max(0, Math.min(n - 1, Math.round(((px - left) / (right - left)) * (n - 1)))) : null);

    const path = (key, [a, b]) => {
        let d = '';
        for (let i = a; i <= b; i += 1) d += `${i === a ? 'M' : 'L'}${x(i).toFixed(1)},${y(points[i][key]).toFixed(1)}`;
        return d;
    };
    // A line is cut where a value is missing and where the estimate ends; both pieces share that point.
    const pieces = (key) => runs(points, (p) => p[key] !== null).flatMap(([a, b]) => {
        const split = soft ? points.findIndex((p, i) => i >= a && i <= b && !soft(p)) : a;
        if (split === -1) return [{ from: a, to: b, dashed: true }];
        return [split > a && { from: a, to: split, dashed: true }, { from: split, to: b, dashed: false }].filter(Boolean);
    });
    const p = index === null || index >= n ? null : points[index];

    return (
        <Plot
            label={label} height={height} width={width} boxRef={boxRef} index={p ? index : null} setIndex={setIndex}
            pick={pick} step={arrows(n)} start={n - 1}
            tip={p && {
                x: x(index),
                y: y(Math.max(...series.map((s) => p[s.key] ?? 0))),
                title: tipTitle(p),
                rows: tipRows?.(p) ?? series.map((s) => ({ label: s.label, value: format(p[s.key]), color: s.color })),
                note: tipNote?.(p),
            }}
        >
            <Bands bands={bands} x={x} half={n > 1 ? (right - left) / (n - 1) / 2 : 20} top={PAD.top} bottom={bottom} left={left} right={right} />
            <Axes ticks={ticks} y={y} width={width} left={left} right={PAD.right} format={format} />
            {(xAt ?? labelled(n, right - left, xEvery)).map((i) => (
                <text key={i} x={x(i)} y={height - 8} textAnchor={i === n - 1 ? 'end' : x(i) < left + 16 ? 'start' : 'middle'} className="an-axis">
                    {xLabel(points[i])}
                </text>
            ))}
            {limit !== undefined && <line x1={left} x2={right} y1={y(limit)} y2={y(limit)} className="an-limit" />}
            {series.map((s) => pieces(s.key).map((piece) => (
                <g key={`${s.key}-${piece.from}-${piece.dashed}`}>
                    {s.area && (
                        <path d={`${path(s.key, [piece.from, piece.to])}L${x(piece.to)},${bottom}L${x(piece.from)},${bottom}Z`} fill={s.color} opacity={piece.dashed ? 0.04 : 0.08} />
                    )}
                    {piece.from === piece.to
                        ? <circle cx={x(piece.from)} cy={y(points[piece.from][s.key])} r="3" fill={s.color} />
                        : <path d={path(s.key, [piece.from, piece.to])} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap={piece.dashed ? 'butt' : 'round'} strokeDasharray={piece.dashed ? '5 4' : undefined} />}
                </g>
            )))}
            {p && <line x1={x(index)} x2={x(index)} y1={PAD.top} y2={bottom} className="an-cross" />}
            {p && series.map((s) => p[s.key] !== null && (
                <circle key={s.key} cx={x(index)} cy={y(p[s.key])} r="5" fill={s.color} stroke="#fff" strokeWidth="2" />
            ))}
        </Plot>
    );
}

/** A column with its top corners rounded and its foot flat on the baseline. */
function column(x, y, w, h, round) {
    const r = Math.min(round, w / 2, h);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/** Columns over time, stacked in the order of `series` (first at the foot). */
export function ColumnChart({
    label, points, series, xLabel, xEvery = 60, tipTitle, tipRows, tipNote, soft, bands = [], height = 220, format = num, ticks: tickCount = 4,
}) {
    const [boxRef, width] = useWidth();
    const [index, setIndex] = useState(null);
    const n = points.length;
    const left = PAD.left;
    const right = width - PAD.right;
    const bottom = height - PAD.bottom;
    const slot = (right - left) / Math.max(1, n);
    const bar = Math.max(1, Math.min(24, slot - (slot > 6 ? Math.max(2, slot * 0.28) : slot > 3 ? 1 : 0)));
    const x = (i) => left + slot * (i + 0.5);
    const totals = points.map((p) => series.reduce((a, s) => a + (p[s.key] ?? 0), 0));
    const ticks = axisTicks(Math.max(...totals, 0), tickCount);
    const y = (v) => bottom - (v / ticks[ticks.length - 1]) * (bottom - PAD.top);
    const pick = (px) => (width ? Math.max(0, Math.min(n - 1, Math.floor((px - left) / slot))) : null);
    const p = index === null || index >= n ? null : points[index];

    return (
        <Plot
            label={label} height={height} width={width} boxRef={boxRef} index={p ? index : null} setIndex={setIndex}
            pick={pick} step={arrows(n)} start={n - 1}
            tip={p && {
                x: x(index), y: y(totals[index]), title: tipTitle(p),
                rows: tipRows?.(p) ?? [...series].reverse().map((s) => ({ label: s.label, value: format(p[s.key]), color: s.color })),
                note: tipNote?.(p),
            }}
        >
            <Bands bands={bands} x={x} half={slot / 2} top={PAD.top} bottom={bottom} left={left} right={right} />
            <Axes ticks={ticks} y={y} width={width} left={left} right={PAD.right} format={format} />
            {labelled(n, right - left, xEvery).map((i) => (
                <text
                    key={i} y={height - 8} className="an-axis"
                    x={i === n - 1 && slot < 40 ? right : x(i)} textAnchor={i === n - 1 && slot < 40 ? 'end' : 'middle'}
                >
                    {xLabel(points[i])}
                </text>
            ))}
            {points.map((point, i) => {
                let below = 0;
                const drawn = series.filter((s) => (point[s.key] ?? 0) > 0);
                return (
                    <g key={i} opacity={(index === null || index === i ? 1 : 0.55) * (soft?.(point) ? 0.5 : 1)}>
                        {drawn.map((s, k) => {
                            const foot = y(below);
                            below += point[s.key];
                            const head = y(below);
                            const h = Math.max(1, foot - head - (k > 0 ? 2 : 0));
                            return <path key={s.key} d={column(x(i) - bar / 2, foot - (k > 0 ? 2 : 0) - h, bar, h, k === drawn.length - 1 ? 3 : 0)} fill={s.color} />;
                        })}
                    </g>
                );
            })}
        </Plot>
    );
}

// Grey for nobody, then one blue from light to dark, ending in the brand navy.
export const SHADES = ['#f0f1f3', '#cddaec', '#9db7da', '#668cc2', '#36609c', '#102c57'];
const shadeOf = (v, max) => (v > 0 && max > 0 ? SHADES[Math.min(SHADES.length - 1, Math.ceil((v / max) * (SHADES.length - 1)))] : SHADES[0]);

/**
 * Weekday by hour, coloured by the average. Wide: days down, hours across. Narrow (a phone): hours
 * down and days across, so a cell is wide enough to read and to tap.
 */
export function Heatmap({ label, cells, unit = 'students' }) {
    const [boxRef, width] = useWidth();
    const [index, setIndex] = useState(null);
    const tall = width > 0 && width < 560;
    const left = tall ? 46 : 38;
    const top = tall ? 22 : 0;
    const across = tall ? 7 : 24;
    const down = tall ? 24 : 7;
    const cw = (width - left) / across;
    const ch = tall ? 19 : 30;
    const height = tall ? top + down * ch : down * ch + 22;
    const max = Math.max(0, ...cells.map((c) => c.average ?? 0));
    const place = (c) => (tall ? [c.weekday, c.hour] : [c.hour, c.weekday]);
    const indexAt = (col, row) => (tall ? col * 24 + row : row * 24 + col);
    const pick = (px, py) => {
        const col = Math.floor((px - left) / cw);
        const row = Math.floor((py - top) / ch);
        return col < 0 || row < 0 || col >= across || row >= down ? null : indexAt(col, row);
    };
    const step = (i, key) => {
        const [col, row] = place(cells[i]);
        const to = { ArrowLeft: [col - 1, row], ArrowRight: [col + 1, row], ArrowUp: [col, row - 1], ArrowDown: [col, row + 1] }[key];
        if (!to) return null;
        return indexAt(Math.max(0, Math.min(across - 1, to[0])), Math.max(0, Math.min(down - 1, to[1])));
    };
    const busiest = cells.reduce((best, c, i) => ((c.average ?? 0) > (cells[best].average ?? 0) ? i : best), 0);
    const cell = index === null ? null : cells[index];
    const at = cell && place(cell);

    return (
        <Plot
            label={label} height={width ? height : 232} width={width} boxRef={boxRef} index={index} setIndex={setIndex} pick={pick} step={step} start={busiest}
            tip={cell && {
                x: left + (at[0] + 0.5) * cw, y: top + (at[1] + 0.5) * ch,
                title: `${WEEKDAYS[cell.weekday]}, ${hourSpan(cell.hour)}`,
                rows: cell.average === null
                    ? [{ label: 'Fewer than 5 students', value: DASH }]
                    : [{ label: `${unit} on average`, value: num(cell.average) }],
                note: cell.average === null ? undefined : `${num(cell.total)} in all`,
            }}
        >
            {tall
                ? WEEKDAYS_SHORT.map((d, i) => <text key={d} x={left + (i + 0.5) * cw} y="14" textAnchor="middle" className="an-axis">{d}</text>)
                : WEEKDAYS_SHORT.map((d, i) => <text key={d} x="0" y={(i + 0.5) * ch + 4} className="an-axis">{d}</text>)}
            {Array.from({ length: tall ? 12 : 8 }, (_, i) => i * (tall ? 2 : 3)).map((h) => (tall
                ? <text key={h} x="0" y={top + (h + 0.5) * ch + 4} className="an-axis">{hourName(h)}</text>
                : <text key={h} x={left + h * cw + 1} y={height - 6} className="an-axis">{hourName(h)}</text>
            ))}
            {cells.map((c, i) => {
                const [col, row] = place(c);
                return (
                    <rect
                        key={i} x={left + col * cw + 1} y={top + row * ch + 1} width={Math.max(1, cw - 2)} height={ch - 2} rx="2"
                        fill={c.average === null ? '#fff' : shadeOf(c.average, max)}
                        stroke={i === index ? '#0f0f0f' : c.average === null ? '#c4c9d1' : 'none'} strokeWidth={i === index ? 2 : 1}
                    />
                );
            })}
        </Plot>
    );
}

/** What the heatmap's shades mean. */
export function HeatKey({ cells }) {
    const max = Math.max(0, ...cells.map((c) => c.average ?? 0));
    return (
        <div className="an-heatkey">
            {cells.some((c) => c.average === null) && <><i className="an-few" /><span className="an-few-name">fewer than 5</span></>}
            <span>0</span>
            {SHADES.map((c) => <i key={c} style={{ background: c }} />)}
            <span>{num(max)} students</span>
        </div>
    );
}

/**
 * How many viewings were still running at each point of a video, from the API's `stops`
 * (viewings that ended in each 5%).
 */
export function DropOffChart({ stops, plays, title }) {
    let left = plays;
    const points = [{ at: 0, watching: plays, stopped: 0 }];
    stops.slice(0, -1).forEach((s, i) => {
        left -= s;
        points.push({ at: (i + 1) * 5, watching: left, stopped: s });
    });
    points.push({ at: 100, watching: left, stopped: 0 });
    return (
        <LineChart
            label={`Viewings still running through ${title}`}
            points={points}
            series={[{ key: 'watching', label: 'still watching', color: 'var(--an-1)', area: true }]}
            xLabel={(p) => `${p.at}%`} xAt={[0, 5, 10, 15, 20]} height={200} ticks={3}
            tipTitle={(p) => (p.at === 0 ? 'Start of the video' : p.at === 100 ? 'End of the video' : `${p.at}% into the video`)}
            tipRows={(p) => [
                { label: `of ${num(plays)} still watching`, value: num(p.watching) },
                ...(p.stopped ? [{ label: 'stopped just before', value: num(p.stopped) }] : []),
            ]}
        />
    );
}

/** One student: minutes watched each day, and below it the hours they were here. Both share the days. */
export function StudentDays({ days, all, name, xLabel, tipTitle }) {
    const [boxRef, width] = useWidth();
    const [index, setIndex] = useState(null);
    const byDate = new Map(days.map((d) => [d.date, d]));
    const n = all.length;
    const left = PAD.left;
    const slot = (width - left) / Math.max(1, n);
    const bar = Math.max(1, Math.min(24, slot * 0.72));
    const barsTop = 22;
    const barsFoot = 132;
    const gridTop = 162;
    const rh = 6;
    const height = gridTop + 24 * rh + 26;
    const clip = useId();
    const x = (i) => left + slot * (i + 0.5);
    const mins = (d) => (d?.watch_seconds ?? 0) / 60;
    const ticks = axisTicks(Math.max(...days.map(mins), 1), 3);
    const y = (v) => barsFoot - (v / ticks[ticks.length - 1]) * (barsFoot - barsTop);
    const picked = index === null ? null : all[index];
    const d = picked && byDate.get(picked);
    const pick = useCallback((px) => (width ? Math.max(0, Math.min(n - 1, Math.floor((px - left) / slot))) : null), [width, n, left, slot]);

    return (
        <Plot
            label={`When ${name} was on EduTube`} height={height} width={width} boxRef={boxRef} index={index} setIndex={setIndex}
            pick={pick} step={arrows(n)} start={n - 1}
            tip={picked && {
                x: x(index), y: 90, title: tipTitle(picked),
                rows: d
                    ? [
                        { label: 'watched', value: d.watch_seconds === null ? DASH : `${num(mins(d))} min` },
                        { label: d.plays === 1 ? 'play' : 'plays', value: num(d.plays) },
                        { label: d.page_views === 1 ? 'page' : 'pages', value: num(d.page_views) },
                    ]
                    : [{ label: 'visits', value: '0' }],
                note: d ? `Here at ${d.hours.map((h) => hourName(h)).join(', ')}${d.estimated ? '. Estimated from watch history' : ''}` : undefined,
            }}
        >
            <text x="0" y="10" className="an-axis">Minutes watched</text>
            <Axes ticks={ticks} y={y} width={width} left={left} right={0} format={num} />
            <text x="0" y={gridTop - 9} className="an-axis">Hours of the day</text>
            {[0, 6, 12, 18].map((h) => <text key={h} x="0" y={gridTop + h * rh + 8} className="an-axis">{hourName(h)}</text>)}
            <clipPath id={clip}><rect x={left} y={gridTop} width={Math.max(0, width - left)} height={24 * rh} /></clipPath>
            <g clipPath={`url(#${clip})`}>
                {all.map((date, i) => <rect key={date} x={x(i) - bar / 2} y={gridTop} width={bar} height={24 * rh} fill={i === index ? '#e2e5ea' : SHADES[0]} />)}
                {all.map((date, i) => byDate.get(date)?.hours.map((h) => (
                    <rect key={`${date}-${h}`} x={x(i) - bar / 2} y={gridTop + h * rh} width={bar} height={rh} fill="var(--an-1)" opacity={byDate.get(date).estimated ? 0.45 : 1} />
                )))}
            </g>
            {all.map((date, i) => {
                const m = mins(byDate.get(date));
                return m > 0 && <path key={date} d={column(x(i) - bar / 2, y(m), bar, barsFoot - y(m), 3)} fill="var(--an-1)" opacity={index === null || index === i ? 1 : 0.55} />;
            })}
            {labelled(n, width - left, 60).map((i) => (
                <text key={i} x={i === n - 1 ? width : x(i)} y={height - 8} textAnchor={i === n - 1 ? 'end' : 'middle'} className="an-axis">{xLabel(all[i])}</text>
            ))}
        </Plot>
    );
}
