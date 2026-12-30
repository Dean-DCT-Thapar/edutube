'use client'
import ArrowBackOutlined from '@mui/icons-material/ArrowBackOutlined';
import { DataTable, Empty, Figures, Section } from './parts';
import { StudentDays } from './charts';
import { DASH, hours, num, plural } from './format';
import { dayName, eachDay, hourName, istDate, moment, shortDate } from './dates';
import { TODAY } from './fixtures/usage';
import { RangeBar } from './Period';

const DEVICE = { phone: 'phone', tablet: 'tablet', desktop: 'laptop' };
const code = (c) => [c.course_code, c.instance_name].filter(Boolean).join(' · ');

export default function StudentDetail({ data, picker, onBack }) {
    const back = (
        <button type="button" className="an-back" onClick={onBack}><ArrowBackOutlined aria-hidden="true" />All students</button>
    );
    if (!data) return <>{back}<Empty title="No such student">The account may have been deleted.</Empty></>;
    const { student: who, days, courses, lectures, devices, range } = data;
    const watched = days.filter((d) => d.watch_seconds !== null);
    // Programme, branch, year and section show once the accounts have them; today they are null.
    const about = [who.programme, who.branch, who.year && `Year ${who.year}`, who.section].filter(Boolean);
    const newest = [...days].reverse();
    return (
        <>
            <RangeBar data={data} picker={picker} />
            {back}
            <div className="an-who">
                <h2>{who.name}</h2>
                <p>{[`Roll number ${who.roll_number}`, ...about, `joined ${shortDate(istDate(who.created_at), true)}`].join(' · ')}</p>
            </div>
            <Figures
                items={[
                    { label: 'Last seen', value: moment(data.last_seen, TODAY) },
                    { label: 'Days active', value: `${num(days.length)} of ${num(range.days)}` },
                    { label: 'Watched', value: watched.length ? hours(watched.reduce((a, d) => a + d.watch_seconds, 0)) : DASH },
                    { label: 'Devices', value: devices.length ? devices.map((d) => DEVICE[d]).join(', ').replace(/^./, (c) => c.toUpperCase()) : DASH },
                ]}
            />
            <Section
                title="When they were here"
                sub={days.some((d) => d.estimated) ? 'Paler hours are estimated from watch history: only the first and last time in a lecture is known.' : undefined}
                table={(
                    <DataTable
                        label="Active days" scroll rows={newest} rowKey={(d) => d.date}
                        columns={[
                            { key: 'date', label: 'Day', show: (d) => dayName(d.date) },
                            { key: 'hours', label: 'Hours', show: (d) => d.hours.map(hourName).join(', ') },
                            { key: 'w', label: 'Watched', num: true, show: (d) => hours(d.watch_seconds) },
                            { key: 'p', label: 'Plays', num: true, show: (d) => num(d.plays) },
                            { key: 'v', label: 'Pages', num: true, show: (d) => num(d.page_views) },
                        ]}
                    />
                )}
            >
                {days.length
                    ? <StudentDays days={days} all={eachDay(range.from, range.to)} name={who.name} xLabel={shortDate} tipTitle={dayName} />
                    : <Empty title="Not here in these days" />}
            </Section>
            <Section title="Courses" sub="Of all time, whatever the days above.">
                <DataTable
                    label="Courses" rows={courses} rowKey={(c) => c.id}
                    columns={[
                        { key: 'name', label: 'Course', show: (c) => <>{c.name}<small>{code(c)}{!c.enrolled && ' · not enrolled'}</small></> },
                        { key: 'o', label: 'Opened', num: true, show: (c) => `${num(c.lectures_opened)} of ${num(c.lectures)}` },
                        { key: 'd', label: 'Completed', num: true, show: (c) => num(c.lectures_completed) },
                        { key: 'l', label: 'Last watched', show: (c) => (c.last_watched ? moment(c.last_watched, TODAY) : DASH) },
                    ]}
                />
            </Section>
            <Section title="Lectures" sub={`The latest ${lectures.items.length} of ${plural(lectures.total, 'lecture')}. Completed means at least 90% watched.`}>
                <DataTable
                    label="Lectures" rows={lectures.items} rowKey={(l) => l.id}
                    columns={[
                        { key: 't', label: 'Lecture', show: (l) => <>{l.title}<small>{l.course}</small></> },
                        { key: 'p', label: 'Progress', show: (l) => <span className="an-progress"><i aria-hidden="true"><i style={{ width: `${l.progress}%` }} /></i>{l.completed ? 'Completed' : `${l.progress}%`}</span> },
                        { key: 'l', label: 'Last watched', show: (l) => moment(l.last_watched, TODAY) },
                    ]}
                />
            </Section>
        </>
    );
}
