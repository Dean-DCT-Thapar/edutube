'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import frontendApi from '@/utils/frontendApiClient';
import { isSignedOutError, verifyAuthOnce } from '@/utils/authStatus';
import { redirectToLogin } from '@/utils/loginRedirect';
import AdminLayout from '../../component/AdminLayout';
import DailyChart from './DailyChart';
import UsageHeatmap from './UsageHeatmap';
import {
    DEFAULT_PERIOD, PERIODS, busiestLabel, formatCount, formatRange, hasActivity, heatmapGrid, normalizePeriod, percentOf,
} from './analytics';

const CARD = 'bg-white rounded-lg shadow-sm border border-gray-200';

function Card({ title, aside, children, className = '' }) {
    return (
        <section className={`${CARD} ${className}`}>
            <div className="px-4 sm:px-6 py-4 border-b border-gray-200 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
                {aside}
            </div>
            <div className="p-4 sm:p-6">{children}</div>
        </section>
    );
}

function PeriodSwitch({ value, onChange, disabled }) {
    return (
        <div className="self-start sm:self-auto inline-flex rounded-lg border border-gray-300 bg-white p-0.5" role="group" aria-label="Period">
            {PERIODS.map((p) => (
                <button
                    key={p.id}
                    type="button"
                    aria-pressed={value === p.id}
                    disabled={disabled}
                    onClick={() => onChange(p.id)}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                        value === p.id ? 'bg-primary-800 text-white' : 'text-gray-700 hover:bg-gray-50'
                    }`}
                >
                    {p.label}
                </button>
            ))}
        </div>
    );
}

function StatRow({ totals }) {
    const stats = [
        { label: 'Students', value: totals.students, note: 'registered' },
        { label: 'Active students', value: totals.active_students, note: `${percentOf(totals.active_students, totals.students) || '0%'} of students watched` },
        { label: 'Sign-ins', value: totals.sign_ins, note: 'login sessions' },
        { label: 'Lectures watched', value: totals.lectures_watched, note: 'started or continued' },
    ];
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {stats.map((s) => (
                <div key={s.label} className={`${CARD} p-4 sm:p-6`}>
                    <p className="text-sm font-medium text-gray-600">{s.label}</p>
                    <p className="mt-1 text-2xl font-bold text-gray-900 tabular-nums">{formatCount(s.value)}</p>
                    <p className="mt-1 text-xs text-gray-500">{s.note}</p>
                </div>
            ))}
        </div>
    );
}

function Table({ head, rows, empty }) {
    if (!rows.length) return <p className="text-sm text-gray-500 py-6 text-center">{empty}</p>;
    return (
        <div className="-mx-4 sm:-mx-6 overflow-x-auto">
            <table className="min-w-full text-sm">
                <thead>
                    <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {head.map((h) => (
                            <th key={h.label} scope="col" className={`px-4 sm:px-6 pb-2 font-medium whitespace-nowrap ${h.className || ''}`}>{h.label}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">{rows}</tbody>
            </table>
        </div>
    );
}

const NUM = 'px-4 sm:px-6 py-3 text-right tabular-nums text-gray-900 whitespace-nowrap';

function TopCourses({ courses }) {
    return (
        <Table
            empty="No course was watched in this period."
            head={[
                { label: 'Course' },
                { label: 'Students', className: 'text-right' },
                { label: 'Watches', className: 'text-right' },
            ]}
            rows={courses.map((c) => (
                <tr key={c.id}>
                    <td className="px-4 sm:px-6 py-3">
                        <p className="font-medium text-gray-900">{c.name}</p>
                        <p className="text-xs text-gray-500">{c.teacher}</p>
                    </td>
                    <td className={NUM}>{formatCount(c.active_students)}</td>
                    <td className={NUM}>{formatCount(c.watches)}</td>
                </tr>
            ))}
        />
    );
}

function TopLectures({ lectures }) {
    return (
        <Table
            empty="No lecture was watched in this period."
            head={[
                { label: 'Lecture' },
                { label: 'Watches', className: 'text-right' },
                { label: 'Avg. watched', className: 'text-right' },
            ]}
            rows={lectures.map((l) => (
                <tr key={l.id}>
                    <td className="px-4 sm:px-6 py-3">
                        <p className="font-medium text-gray-900">{l.title}</p>
                        <p className="text-xs text-gray-500">{l.course}</p>
                    </td>
                    <td className={NUM}>{formatCount(l.watches)}</td>
                    <td className={NUM}>{`${Math.round(Number(l.avg_progress) || 0)}%`}</td>
                </tr>
            ))}
        />
    );
}

function Skeleton() {
    return (
        <div className="animate-pulse space-y-6" aria-label="Loading analytics">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {[0, 1, 2, 3].map((i) => <div key={i} className="bg-gray-200 h-24 sm:h-28 rounded-lg" />)}
            </div>
            <div className="bg-gray-200 h-72 rounded-lg" />
            <div className="bg-gray-200 h-64 rounded-lg" />
        </div>
    );
}

function Analytics({ data, period }) {
    const grid = heatmapGrid(data.heatmap);
    const busiest = busiestLabel(data.busiest, grid.max);
    const periodLabel = PERIODS.find((p) => p.id === period)?.label || 'period';

    return (
        <>
            <StatRow totals={data.totals} />
            {hasActivity(data) ? (
                <>
                    <Card title="Daily activity">
                        <DailyChart daily={data.daily || []} />
                    </Card>
                    <Card
                        title="When it's used"
                        aside={busiest ? <p className="text-sm text-gray-600">Busiest: <span className="font-medium text-gray-900">{busiest}</span></p> : null}
                    >
                        <UsageHeatmap grid={grid} />
                    </Card>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                        <Card title="Top courses">
                            <TopCourses courses={data.top_courses || []} />
                        </Card>
                        <Card title="Top lectures">
                            <TopLectures lectures={data.top_lectures || []} />
                        </Card>
                    </div>
                </>
            ) : (
                <section className={`${CARD} px-6 py-12 text-center`}>
                    <p className="text-base font-medium text-gray-900">No activity in the last {periodLabel}</p>
                    <p className="mt-1 text-sm text-gray-600">
                        No student signed in or watched a lecture{period === '90d' ? '.' : '. Try a longer period.'}
                    </p>
                </section>
            )}
        </>
    );
}

export default function AdminAnalyticsPage() {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [period, setPeriod] = useState(DEFAULT_PERIOD);
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const latest = useRef(0);

    useEffect(() => {
        verifyAuthOnce()
            .then((auth) => {
                if (auth?.role !== 'admin') throw new Error('Administrators only.');
                setUser(auth);
            })
            .catch((err) => {
                if (isSignedOutError(err)) redirectToLogin(router);
                else { setError(err.message || 'Could not check your sign-in.'); setLoading(false); }
            });
    }, [router]);

    const load = useCallback((which) => {
        const id = ++latest.current;
        setLoading(true);
        setError('');
        frontendApi.get(`/api/admin/analytics/basic?period=${normalizePeriod(which)}`)
            .then((res) => {
                if (id !== latest.current) return;
                setData(res);
                setLoading(false);
            })
            .catch((err) => {
                if (id !== latest.current) return;
                setError(err.status === 403 ? 'Administrators only.' : 'Analytics could not be loaded.');
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        if (user) load(period);
    }, [user, period, load]);

    const range = data ? formatRange(data.from, data.to) : '';

    return (
        <AdminLayout title="Analytics" userName={user?.name}>
            <div className="space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
                        <p className="mt-1 text-sm text-gray-600">
                            How students use EduTube{range ? `, ${range}` : ''}. Times are India time.
                        </p>
                    </div>
                    <PeriodSwitch value={period} onChange={setPeriod} disabled={!user} />
                </div>

                {error ? (
                    <section className={`${CARD} px-6 py-12 text-center`} role="alert">
                        <p className="text-base font-medium text-gray-900">{error}</p>
                        {user && (
                            <button
                                type="button"
                                onClick={() => load(period)}
                                className="mt-4 inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                            >
                                Try again
                            </button>
                        )}
                    </section>
                ) : !data ? (
                    <Skeleton />
                ) : (
                    <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
                        <Analytics data={data} period={data.period || period} />
                        {data.caveat && <p className="text-xs text-gray-500">{data.caveat}</p>}
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
