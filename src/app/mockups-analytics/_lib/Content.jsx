'use client'
import { useState } from 'react';
import { DataTable, DropOff, Empty, NoData, Ranked, Section, Segmented } from './parts';
import { hours, num, plural } from './format';
import { moment } from './dates';
import { lectureDropOff } from './fixtures/content';
import { TODAY } from './fixtures/usage';
import { RangeBar } from './Period';

const join = (...parts) => parts.filter(Boolean).join(' · ');

export default function Content({ data, picker, lecture, onLecture }) {
    const [by, setBy] = useState('by_viewers');
    const { range } = data;
    if (!data.people_from) {
        return <><RangeBar data={data} picker={picker} /><NoData startedOn={data.recording_started_on} /></>;
    }
    const time = by === 'by_watch_time';
    const people = (n) => `${data.viewers_exact ? '' : 'at most '}${plural(n, 'student')}`;
    const rank = {
        value: (r) => (time ? r.watch_seconds : r.viewers),
        format: time ? hours : num,
    };
    const rest = (r) => (time ? people(r.viewers) : `${hours(r.watch_seconds)} watched`);
    const what = time ? 'Hours watched' : data.viewers_exact ? 'Different students' : 'Different students, at most';
    const none = data.courses_without_views;
    return (
        <>
            <RangeBar data={data} picker={picker}>
                <Segmented label="Rank by" options={[['by_viewers', 'By students'], ['by_watch_time', 'By time watched']]} value={by} onChange={setBy} />
            </RangeBar>
            <div className="an-two an-two-first">
                <Section title="Top courses" sub={what}>
                    <Ranked rows={data.top_courses[by]} {...rank} name={(c) => c.name} sub={(c) => join(c.course_code, c.instance_name, c.teacher, plural(c.plays, 'play'), rest(c))} />
                </Section>
                <Section title="Top lectures" sub={`${what}. Open one to see where they stop watching.`}>
                    <Ranked
                        rows={data.top_lectures[by]} {...rank} name={(l) => l.title} sub={(l) => join(l.course, plural(l.plays, 'play'), rest(l))}
                        openId={lecture} onOpen={onLecture} detail={(l) => <DropOff data={lectureDropOff(l.id, range.from, range.to)} />}
                    />
                </Section>
            </div>
            <Section title="Courses nobody watched" sub={`${plural(none.total, 'course')} with students enrolled, but not one lecture opened in these days.`}>
                <DataTable
                    label="Courses nobody watched" rows={none.items} rowKey={(c) => c.id}
                    columns={[
                        { key: 'n', label: 'Course', show: (c) => <>{c.name}<small>{join(c.course_code, c.instance_name)}</small></> },
                        { key: 't', label: 'Teacher', show: (c) => c.teacher },
                        { key: 'e', label: 'Enrolled', num: true, show: (c) => num(c.enrolled) },
                    ]}
                />
            </Section>
            <div className="an-two">
                <Section title="Searches that found nothing" sub="By anyone, most often first.">
                    {data.failed_searches.length ? (
                        <DataTable
                            label="Searches that found nothing" rows={data.failed_searches} rowKey={(s) => s.term}
                            columns={[
                                { key: 't', label: 'Searched for', show: (s) => s.term },
                                { key: 'z', label: 'Found nothing', num: true, show: (s) => `${num(s.zero_result_searches)} of ${num(s.searches)}` },
                            ]}
                        />
                    ) : <Empty title="None in these days" />}
                </Section>
                <Section title="Videos that would not play" sub="The player reported an error.">
                    {data.embed_errors === null ? <Empty title="Not known for these days" /> : (
                        <DataTable
                            label="Videos that would not play" rows={data.embed_errors} rowKey={(e) => e.id}
                            columns={[
                                { key: 'l', label: 'Lecture', show: (e) => <>{e.title}<small>{e.course}</small></> },
                                { key: 'e', label: 'Failed', num: true, show: (e) => plural(e.errors, 'time') },
                                { key: 'w', label: 'Last', show: (e) => moment(e.last_at, TODAY) },
                            ]}
                        />
                    )}
                </Section>
            </div>
        </>
    );
}
