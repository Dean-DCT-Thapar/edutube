'use client'
import { DataTable, Figures, Legend, NoData, Section, Segmented } from './parts';
import { HeatKey, Heatmap, LineChart } from './charts';
import { hours, minutes, num } from './format';
import { WEEKDAYS, dayName, hourSpan, shortDate } from './dates';
import { RangeBar } from './Period';
import { TODAY } from './fixtures/usage';

export const WEEKS = [['all', 'All days'], ['teaching', 'Teaching weeks'], ['exam', 'Exam weeks']];

/** Stretches of exam days, as bands for a chart. */
export function examBands(points) {
    const bands = [];
    points.forEach((p, i) => {
        if (!p.exam_week) return;
        const last = bands[bands.length - 1];
        if (last && last.to === i - 1) last.to = i;
        else bands.push({ from: i, to: i, label: 'Exam week' });
    });
    return bands;
}

export function kpiItems(kpis, rangeLabel, last) {
    const a = kpis.active_students;
    return [
        { label: rangeLabel === 'Last 7 days' || rangeLabel === 'Last 30 days' ? `Active, ${rangeLabel.toLowerCase()}` : 'Active students', of: a.range },
        { label: 'Active so far today', of: a.today, than: 'yesterday' },
        { label: 'Active this week', of: a.week, than: 'last week' },
        { label: 'Active this semester', of: a.semester, than: 'before it' },
        { label: 'Most online at once', of: kpis.peak_sessions },
        { label: 'New students', of: kpis.new_students },
        { label: 'Returning students', of: kpis.returning_students },
        last,
        { label: 'Watched', of: kpis.watch_seconds, value: hours(kpis.watch_seconds.value), format: hours },
        { label: 'Average visit', of: kpis.avg_visit_seconds, value: minutes(kpis.avg_visit_seconds.value), format: minutes },
    ];
}

/** The heatmap with its filter, its scale and, in words, the busiest hour. */
export function WhenBusy({ heatmap, weeks, onWeeks, title = 'When students are here' }) {
    const { cells, days } = heatmap;
    const top = cells.reduce((best, c) => ((c.average ?? 0) > (best?.average ?? 0) ? c : best), null);
    return (
        <Section
            title={title}
            sub={top
                ? <>Busiest: <b>{WEEKDAYS[top.weekday]}, {hourSpan(top.hour)}</b>, with {num(top.average)} students on average. India time.</>
                : 'None of these days match.'}
            actions={<Segmented label="Which days" options={WEEKS} value={weeks} onChange={onWeeks} />}
            table={(
                <DataTable
                    label="Average students by weekday and hour" scroll rows={Array.from({ length: 24 }, (_, h) => h)}
                    columns={[
                        { key: 'hour', label: 'Hour', show: hourSpan },
                        ...WEEKDAYS.map((d, i) => ({ key: d, label: d.slice(0, 3), num: true, show: (h) => num(cells[i * 24 + h]?.average) })),
                    ]}
                />
            )}
        >
            <Heatmap label="Students by weekday and hour" cells={cells} />
            <div className="an-under"><HeatKey cells={cells} /><span>Average over {num(days)} {days === 1 ? 'day' : 'days'}</span></div>
        </Section>
    );
}

export function DailyLine({ daily, title = 'Active students each day', sub }) {
    const guess = daily.some((d) => d.estimated);
    const exams = examBands(daily);
    return (
        <Section
            title={title} sub={sub}
            table={(
                <DataTable
                    label={title} scroll rows={[...daily].reverse()} rowKey={(d) => d.date}
                    columns={[
                        { key: 'date', label: 'Day', show: (d) => dayName(d.date) },
                        { key: 'active', label: 'Active students', num: true, show: (d) => num(d.active_students) },
                        { key: 'note', label: 'Note', show: (d) => [d.exam_week && 'exam week', d.estimated && 'estimated'].filter(Boolean).join(', ') || 'none' },
                    ]}
                />
            )}
        >
            <LineChart
                label={title} points={daily} bands={exams} height={260}
                series={[{ key: 'active_students', label: 'active students', color: 'var(--an-1)', area: true }]}
                soft={guess ? (d) => d.estimated : undefined}
                xLabel={(d) => shortDate(d.date)} xEvery={64}
                tipTitle={(d) => dayName(d.date)}
                tipNote={(d) => [d.exam_week && 'Exam week', d.estimated && 'Estimated from watch history'].filter(Boolean).join('. ') || undefined}
            />
            {guess && <Legend items={[{ label: 'Recorded', color: 'var(--an-1)', kind: 'line' }, { label: 'Estimated from watch history', color: 'var(--an-1)', kind: 'dash' }].slice(daily.every((d) => d.estimated) ? 1 : 0)} />}
        </Section>
    );
}

export default function Overview({ data, picker, period, weeks, onWeeks }) {
    const { kpis } = data;
    const empty = !data.people_from;
    return (
        <>
            <RangeBar data={data} compared={!empty} picker={picker} />
            <Figures items={kpiItems(kpis, period.label, { label: 'New sign-ups', of: kpis.new_sign_ups })} wide={5} />
            {empty ? <NoData startedOn={data.recording_started_on} /> : (
                <>
                    <WhenBusy heatmap={data.heatmap} weeks={weeks} onWeeks={onWeeks} />
                    <DailyLine daily={data.daily} sub={data.range.to === TODAY ? 'Today is still going.' : undefined} />
                </>
            )}
        </>
    );
}
