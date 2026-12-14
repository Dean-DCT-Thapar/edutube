'use client';
import { useEffect, useRef, useState } from 'react';
import { chartGeometry, formatCount, formatDay, nearestIndex } from './analytics';

const SERIES = [
    { key: 'active_students', label: 'Active students', one: 'active student', color: '#102c57' },
    { key: 'sign_ins', label: 'Sign-ins', one: 'sign-in', color: '#94a3b8' },
];

function useWidth() {
    const ref = useRef(null);
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    return [ref, width];
}

function plural(n, one) {
    return `${formatCount(n)} ${one}${Number(n) === 1 ? '' : 's'}`;
}

/** Active students and sign-ins per day, as two lines. Hover or tap a day for its numbers. */
export default function DailyChart({ daily }) {
    const [ref, width] = useWidth();
    const [hover, setHover] = useState(-1);
    const height = width && width < 480 ? 180 : 220;
    const geo = width ? chartGeometry(daily, SERIES, { width, height }) : null;
    const index = hover >= 0 && hover < daily.length ? hover : daily.length - 1;
    const day = daily[index];

    const onPointer = (event) => {
        if (!geo) return;
        const box = event.currentTarget.getBoundingClientRect();
        setHover(nearestIndex(geo.xs, event.clientX - box.left));
    };

    return (
        <div>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-3">
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                    {SERIES.map((s) => (
                        <li key={s.key} className="inline-flex items-center gap-2">
                            <span className="inline-block w-3 h-0.5 rounded" style={{ background: s.color }} aria-hidden="true" />
                            {s.label}
                        </li>
                    ))}
                </ul>
                {day && (
                    <p className="text-sm text-gray-900" aria-live="polite">
                        <span className="font-medium">{formatDay(day.date)}:</span>{' '}
                        {SERIES.map((s) => plural(day[s.key], s.one)).join(', ')}
                    </p>
                )}
            </div>
            <div ref={ref} className="w-full" style={{ height }}>
                {geo && (
                    <svg
                        width={width}
                        height={height}
                        role="img"
                        aria-label="Active students and sign-ins per day"
                        className="block touch-pan-y select-none"
                        onPointerMove={onPointer}
                        onPointerDown={onPointer}
                        onPointerLeave={() => setHover(-1)}
                    >
                        {geo.ticks.map((t) => (
                            <g key={t.value}>
                                <line x1={geo.plot.left} x2={geo.plot.right} y1={t.y} y2={t.y} stroke="#e5e7eb" />
                                <text x={geo.plot.left - 8} y={t.y} dy="0.32em" textAnchor="end" fontSize="11" fill="#6b7280">
                                    {formatCount(t.value)}
                                </text>
                            </g>
                        ))}
                        {geo.labels.map((l) => (
                            <text key={l.index} x={l.x} y={geo.plot.bottom + 16} textAnchor={l.index === daily.length - 1 ? 'end' : 'middle'} fontSize="11" fill="#6b7280">
                                {l.text}
                            </text>
                        ))}
                        {hover >= 0 && (
                            <line x1={geo.xs[index]} x2={geo.xs[index]} y1={geo.plot.top} y2={geo.plot.bottom} stroke="#d1d5db" />
                        )}
                        {geo.paths.map((p, i) => (
                            <path key={p.key} d={p.d} fill="none" stroke={SERIES[i].color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
                        ))}
                        {hover >= 0 && geo.paths.map((p, i) => (
                            <circle key={p.key} cx={p.points[index].x} cy={p.points[index].y} r="3.5" fill="#fff" stroke={SERIES[i].color} strokeWidth="2" />
                        ))}
                    </svg>
                )}
            </div>
        </div>
    );
}
