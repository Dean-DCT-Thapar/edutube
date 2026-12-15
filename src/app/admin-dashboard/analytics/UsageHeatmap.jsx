'use client';
import { WEEKDAYS, WEEKDAYS_SHORT, formatCount, formatHour, heatLevel, shortHour } from './analytics';

// Shades of the accent (#102c57), lightest for the quietest hours; grey for none.
const SHADES = ['#f3f4f6', 'rgba(16, 44, 87, 0.18)', 'rgba(16, 44, 87, 0.4)', 'rgba(16, 44, 87, 0.65)', 'rgba(16, 44, 87, 0.9)'];
const HOURS = Array.from({ length: 24 }, (_, h) => h);
const GRID = { gridTemplateColumns: '2.25rem repeat(24, minmax(0, 1fr))' };

/** Weekday x hour activity (sign-ins + watch updates), India time. `grid` is heatmapGrid()'s result. */
export default function UsageHeatmap({ grid }) {
    const { rows, max } = grid;
    return (
        <div>
            <div className="grid gap-[2px] sm:gap-[3px]" style={GRID} role="table" aria-label="Activity by weekday and hour">
                {rows.map((row, wd) => (
                    <div key={WEEKDAYS[wd]} className="contents" role="row">
                        <div className="text-xs text-gray-600 self-center pr-2" role="rowheader">{WEEKDAYS_SHORT[wd]}</div>
                        {row.map((count, hour) => {
                            const label = `${WEEKDAYS[wd]} ${formatHour(hour)}: ${formatCount(count)}`;
                            return (
                                <div
                                    key={hour}
                                    role="cell"
                                    title={label}
                                    aria-label={label}
                                    className="h-5 sm:h-7 rounded-sm"
                                    style={{ background: SHADES[heatLevel(count, max)] }}
                                />
                            );
                        })}
                    </div>
                ))}
                <div aria-hidden="true" />
                {HOURS.map((h) => (
                    <div key={h} className="text-[11px] leading-4 text-gray-500 pt-1 whitespace-nowrap overflow-visible" aria-hidden="true">
                        {h % 3 === 0 ? <span className="hidden sm:inline">{shortHour(h)}</span> : null}
                        {h % 6 === 0 ? <span className="sm:hidden">{shortHour(h)}</span> : null}
                    </div>
                ))}
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-gray-500" aria-hidden="true">
                <span className="mr-1">Less</span>
                {SHADES.map((c) => (
                    <span key={c} className="inline-block w-3 h-3 rounded-sm" style={{ background: c }} />
                ))}
                <span className="ml-1">More</span>
            </div>
        </div>
    );
}
