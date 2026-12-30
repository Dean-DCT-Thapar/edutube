'use client'
import { useState } from 'react';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import Avatar from '../../component/Avatar';
import { DataTable, Empty, Figures, Legend, NoData, Section, Segmented } from './parts';
import { ColumnChart } from './charts';
import { DASH, num } from './format';
import { dayName, moment, shortDate, spanText, addDays } from './dates';
import { LOOKUPS, findStudents } from './fixtures/content';
import { TODAY } from './fixtures/usage';
import { RangeBar } from './Period';
import { examBands } from './Overview';

const DEVICES = [['phone', 'Phone'], ['desktop', 'Laptop or desktop'], ['tablet', 'Tablet'], ['unknown', 'Not known (estimated days)']];
const ENTRIES = { shared_link: 'A shared link', direct: 'Straight to EduTube', internal: 'Another EduTube tab', unknown: 'Not known' };

function FindStudent({ onOpen }) {
    const [q, setQ] = useState('');
    const found = findStudents(q);
    const typed = q.trim().length > 1;
    return (
        <Section title="Find a student" sub="Opens one student’s activity. Every time you open a student, it is written to the list of recent lookups.">
            <div className="an-find">
                <SearchOutlined aria-hidden="true" />
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or email" aria-label="Name or email of a student" autoComplete="off" />
            </div>
            <div aria-live="polite">
                {typed && !found.length && <p className="an-foot">No student matches “{q.trim()}”. In this mockup, try “student”.</p>}
                {found.length > 0 && (
                    <ul className="an-people">
                        {found.map((s) => (
                            <li key={s.id}>
                                <button type="button" onClick={() => onOpen(s.id)}>
                                    <Avatar userId={s.id} name={s.name} size={32} />
                                    <span><b>{s.name}</b><small>{s.email}</small></span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </Section>
    );
}

function Lookups({ onOpen }) {
    return (
        <Section title="Recent lookups" sub="Which admin opened which student. The last 50.">
            <DataTable
                label="Recent lookups" rows={LOOKUPS.lookups} rowKey={(l) => l.id}
                columns={[
                    {
                        key: 'student', label: 'Student',
                        show: (l) => (l.student.name
                            ? <button type="button" className="an-link" onClick={() => onOpen(l.student.id)}>{l.student.name}</button>
                            : <span className="an-quiet">Deleted account</span>),
                    },
                    { key: 'roll', label: 'Roll number', show: (l) => l.student.roll_number ?? DASH },
                    { key: 'admin', label: 'Opened by', show: (l) => l.admin.name },
                    { key: 'at', label: 'When', show: (l) => moment(l.at, TODAY) },
                ]}
            />
        </Section>
    );
}

function Devices({ devices, active }) {
    if (!devices || !(devices.phone + devices.desktop + devices.tablet)) return <Section title="Devices"><Empty title="Not known for these days">Watch history doesn’t say which device was used.</Empty></Section>;
    const rows = DEVICES.map(([key, name]) => ({ key, name, n: devices[key] })).filter((d) => d.key !== 'unknown' || d.n > 0);
    return (
        <Section title="Devices" sub="A student who uses a phone and a laptop counts in both.">
            <ul className="an-bars">
                {rows.map((d) => (
                    <li key={d.key}>
                        <span>{d.name}</span>
                        <b>{num(d.n)}</b>
                        <small>{active ? `${Math.round((d.n / active) * 100)}% of students` : ''}</small>
                        <i aria-hidden="true"><i style={{ width: `${active ? (d.n / active) * 100 : 0}%` }} /></i>
                    </li>
                ))}
            </ul>
        </Section>
    );
}

export default function Students({ data, picker, onOpen }) {
    const [by, setBy] = useState(null);
    if (!data.people_from) {
        return (
            <>
                <RangeBar data={data} picker={picker} />
                <FindStudent onOpen={onOpen} />
                <NoData startedOn={data.recording_started_on} />
                <Lookups onOpen={onOpen} />
            </>
        );
    }
    const { totals, entries } = data;
    // A semester of days is too many columns; start with weeks there.
    const unit = by ?? (data.daily.length > 62 ? 'week' : 'day');
    const daily = unit === 'day';
    const points = daily ? data.daily : data.weekly;
    const title = (p) => (daily ? dayName(p.date) : `Week of ${spanText(p.week, addDays(p.week, 6), false)}`);
    const note = (p) => (daily
        ? [p.exam_week && 'Exam week', p.estimated && 'Estimated from watch history'].filter(Boolean).join('. ') || undefined
        : p.days < 7 ? `Only ${p.days} of its days are counted` : undefined);
    const label = (p) => shortDate(daily ? p.date : p.week);
    const time = { key: 'when', label: daily ? 'Day' : 'Week', show: title };
    const newest = [...points].reverse();
    const chart = { points, xLabel: label, xEvery: 64, tipTitle: title, tipNote: note, soft: (p) => p.estimated, bands: daily ? examBands(points) : [] };
    const small = (name, sub, key, unitName) => (
        <Section title={name} sub={sub} table={<DataTable label={name} scroll rows={newest} columns={[time, { key, label: name, num: true, show: (p) => num(p[key]) }]} />}>
            <ColumnChart label={name} series={[{ key, label: unitName, color: 'var(--an-1)' }]} height={196} {...chart} soft={key === 'sign_ups' ? undefined : chart.soft} />
        </Section>
    );

    return (
        <>
            <RangeBar data={data} picker={picker} />
            <FindStudent onOpen={onOpen} />
            <div className="an-gap" />
            <Figures
                items={[
                    { label: 'Active students', value: num(totals.active_students) },
                    { label: 'New students', value: num(totals.new_students) },
                    { label: 'Returning students', value: num(totals.returning_students) },
                    { label: 'New sign-ups', value: num(totals.sign_ups) },
                ]}
            />
            <Section
                title={daily ? 'Active students each day' : 'Active students each week'}
                actions={<Segmented label="Group the charts by" options={[['day', 'By day'], ['week', 'By week']]} value={unit} onChange={setBy} />}
                table={(
                    <DataTable
                        label="Active students" scroll rows={newest}
                        columns={[
                            time,
                            { key: 'a', label: 'Active', num: true, show: (p) => num(p.active_students) },
                            { key: 'r', label: 'Returning', num: true, show: (p) => num(p.returning_students) },
                            { key: 'n', label: 'New', num: true, show: (p) => num(p.new_students) },
                        ]}
                    />
                )}
            >
                <ColumnChart
                    label="Active students" series={[{ key: 'active_students', label: 'active', color: 'var(--an-1)' }]} height={240} {...chart}
                    tipRows={(p) => [
                        { label: 'active', value: num(p.active_students) },
                        { label: 'returning', value: num(p.returning_students) },
                        { label: 'new', value: num(p.new_students) },
                    ]}
                />
                {data.range.estimated && <Legend items={[{ label: 'Recorded', color: 'var(--an-1)' }, { label: 'Estimated from watch history', color: 'rgba(16, 44, 87, 0.5)' }].slice(points.every((p) => p.estimated) ? 1 : 0)} />}
            </Section>
            <div className="an-two">
                {small('New students', 'Their first active day that we know of.', 'new_students', 'new')}
                {small('New sign-ups', 'Student accounts created.', 'sign_ups', 'sign-ups')}
            </div>
            <div className="an-two">
                <Devices devices={data.devices} active={totals.active_students} />
                <Section title="How visits began" sub="A visit is one browser tab. Signed out: visits of people who are not logged in.">
                    {entries.every((e) => e.sessions === null) ? <Empty title="Not known for these days">Visits are recorded from {shortDate(data.visits_from, true)}.</Empty> : (
                        <DataTable
                            label="How visits began" rows={entries} rowKey={(e) => e.entry}
                            columns={[
                                { key: 'entry', label: 'Began with', show: (e) => ENTRIES[e.entry] },
                                { key: 's', label: 'Student visits', num: true, show: (e) => num(e.sessions) },
                                { key: 'p', label: 'Pages opened', num: true, show: (e) => num(e.page_views) },
                                { key: 'gs', label: 'Signed-out visits', num: true, show: (e) => num(e.guest_sessions) },
                                { key: 'gp', label: 'Signed-out pages', num: true, show: (e) => num(e.guest_page_views) },
                            ]}
                        />
                    )}
                </Section>
            </div>
            <Lookups onOpen={onOpen} />
        </>
    );
}
