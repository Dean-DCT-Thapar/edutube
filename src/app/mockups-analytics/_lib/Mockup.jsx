'use client'
// Which view the address asks for. Everything that can be chosen is in the address, so any state
// can be linked to: ?tab= &period= &from= &to= &weeks= &lecture= &student= &hours= &state=empty.
import '@fontsource-variable/inter';
import './mock.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import Frame, { notHere } from './Frame';
import Palette from './Palette';
import PeriodPicker, { readPeriod } from './Period';
import { Segmented } from './parts';
import { TABS } from './tabs';
import Overview, { WEEKS } from './Overview';
import Students from './Students';
import StudentDetail from './StudentDetail';
import Content from './Content';
import Server from './Server';
import Settings from './Settings';
import Teacher from './Teacher';
import { clock } from './dates';
import * as usage from './fixtures/usage';
import { content, student } from './fixtures/content';
import { EMPTY_HEALTH, HEALTH, emptyHistory, history } from './fixtures/server';

const HOURS = [['1h', '1 hour'], ['24h', '24 hours'], ['7d', '7 days'], ['14d', '14 days']];
const oneOf = (options, value) => (options.some(([v]) => v === value) ? value : options[0][0]);

function useAddress() {
    const params = useSearchParams();
    const set = useCallback((changes) => {
        const next = new URLSearchParams(window.location.search);
        Object.entries(changes).forEach(([k, v]) => (v === null || v === undefined ? next.delete(k) : next.set(k, v)));
        const query = next.toString();
        window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
    }, []);
    return [params, set];
}

function Tabs({ tab, onTab }) {
    const list = useRef(null);
    const onKeyDown = (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const i = (TABS.findIndex(([v]) => v === tab) + step + TABS.length) % TABS.length;
        onTab(TABS[i][0]);
        list.current.children[i].focus();
    };
    return (
        <div className="an-tabs" role="tablist" aria-label="Analytics" ref={list} onKeyDown={onKeyDown}>
            {TABS.map(([value, label]) => (
                <button key={value} type="button" role="tab" id={`tab-${value}`} aria-controls="an-view" aria-selected={tab === value} tabIndex={tab === value ? 0 : -1} onClick={() => onTab(value)}>{label}</button>
            ))}
        </div>
    );
}

function Admin() {
    const [params, set] = useAddress();
    const [settings, setSettings] = useState(params.get('settings') === '1');
    const searching = params.get('search') === '1';
    const tab = oneOf(TABS, params.get('tab'));
    const weeks = oneOf(WEEKS, params.get('weeks'));
    const span = params.get('hours') ?? '24h';
    const hours = HOURS.some(([v]) => v === span) ? span : '24h';
    const period = readPeriod(params);
    const empty = params.get('state') === 'empty';
    const studentId = params.get('student');
    const asked = { period: period.period, weeks };
    const { from, to } = period;

    const goTo = (next) => {
        set({ search: null, q: null, student: null, lecture: null, ...next });
        window.scrollTo({ top: 0, behavior: 'instant' });
    };
    useEffect(() => {
        const onKey = (e) => {
            const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
            if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
                e.preventDefault();
                set({ search: '1' });
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [set]);

    const choose = (item) => {
        if (item.page?.tab) goTo({ tab: item.page.tab });
        else if (item.page?.label === 'Analytics') goTo({ tab: null });
        else if (item.user?.role === 'student') goTo({ tab: 'students', student: item.user.id });
        else {
            set({ search: null, q: null });
            notHere(item.title);
        }
    };

    const picker = <PeriodPicker now={period} onPick={set} onEdit={() => setSettings(true)} />;
    let view;
    if (tab === 'overview') view = <Overview picker={picker} data={empty ? usage.emptyOverview() : usage.overview(from, to, asked)} period={period} weeks={weeks} onWeeks={(w) => set({ weeks: w === 'all' ? null : w })} />;
    else if (tab === 'students' && studentId) view = <StudentDetail picker={picker} data={student(studentId, from, to, asked)} onBack={() => goTo({})} />;
    else if (tab === 'students') view = <Students picker={picker} data={empty ? usage.emptyStudents() : usage.students(from, to, asked)} onOpen={(id) => goTo({ student: id })} />;
    else if (tab === 'content') view = <Content picker={picker} data={empty ? usage.emptyContent() : content(from, to, asked)} lecture={Number(params.get('lecture')) || null} onLecture={(id) => set({ lecture: id })} />;
    else {
        view = (
            <>
                <div className="an-bar">
                    <Segmented label="How far back" options={HOURS} value={hours} onChange={(h) => set({ hours: h === '24h' ? null : h })} />
                    <p className="an-range">Read at {clock(usage.NOW)}. Refreshes every 5 seconds while this page is open.</p>
                </div>
                <Server health={empty ? EMPTY_HEALTH : HEALTH} history={empty ? emptyHistory(hours) : history(hours)} />
            </>
        );
    }

    return (
        <Frame role="admin" pathname="/admin-dashboard/analytics" onSearch={() => set({ search: '1' })}>
            <div className="an-head">
                <h1>Analytics</h1>
                <button type="button" className="a-btn a-btn-secondary an-settings" aria-label="Analytics settings" onClick={() => setSettings(true)}><SettingsOutlined aria-hidden="true" /><span>Settings</span></button>
            </div>
            <Tabs tab={tab} onTab={(t) => set({ tab: t === 'overview' ? null : t, student: null, lecture: null })} />
            <div id="an-view" role="tabpanel" aria-labelledby={`tab-${tab}`}>
                {view}
            </div>
            {settings && <Settings onClose={() => setSettings(false)} />}
            {searching && <Palette initial={params.get('q') ?? ''} onClose={() => set({ search: null, q: null })} onChoose={choose} />}
        </Frame>
    );
}

function TeacherPage() {
    const [params, set] = useAddress();
    const weeks = oneOf(WEEKS, params.get('weeks'));
    const period = readPeriod(params);
    const data = params.get('state') === 'empty' ? usage.emptyInsights() : usage.insights(period.from, period.to, { period: period.period, weeks });
    return (
        <Frame role="teacher" pathname="/teacher-dashboard/instances/12" legacy>
            <Teacher
                data={data} period={period} onPeriod={set} weeks={weeks} onWeeks={(w) => set({ weeks: w === 'all' ? null : w })}
                lecture={Number(params.get('lecture')) || null} onLecture={(id) => set({ lecture: id })}
            />
        </Frame>
    );
}

const VIEWS = [
    ['Admin: Overview', '/admin'],
    ['Admin: Students', '/admin?tab=students'],
    ['Admin: one student', '/admin?tab=students&student=77'],
    ['Admin: Content, with one lecture open', '/admin?tab=content&lecture=340'],
    ['Admin: Server', '/admin?tab=server'],
    ['Admin: search', '/admin?search=1&q=te'],
    ['Teacher: a course with Insights', '/teacher'],
];
const STATES = [
    ['Overview before anything is recorded', '/admin?state=empty'],
    ['Overview of the exam weeks', '/admin?period=p3&weeks=exam'],
    ['Overview of this semester', '/admin?period=p1'],
    ['Settings: teacher switch, semesters and exam weeks', '/admin?settings=1'],
    ['Insights before anything is recorded', '/teacher?state=empty'],
];

function Index() {
    const list = (items) => <ul>{items.map(([name, href]) => <li key={href}><a href={`/mockups-analytics${href}`}>{name}</a></li>)}</ul>;
    return (
        <main className="an an-index theme-light">
            <h1>Analytics mockups</h1>
            <p>Made-up numbers, nothing is saved. The tabs, the choice of days, the filters, the search and the charts work.</p>
            <h2>Views</h2>
            {list(VIEWS)}
            <h2>Other states</h2>
            {list(STATES)}
        </main>
    );
}

export default function Mockup({ view }) {
    if (view === 'admin') return <Admin />;
    if (view === 'teacher') return <TeacherPage />;
    return <Index />;
}
