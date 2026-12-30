'use client'
import { useState } from 'react';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import ErrorOutlined from '@mui/icons-material/ErrorOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import { DataTable, Empty, Figures, Legend, Section } from './parts';
import { LineChart } from './charts';
import { DASH, mb, num, one, plural, uptime } from './format';
import { clock, istDate, moment, shortDate } from './dates';
import { TODAY } from './fixtures/usage';

const short = (instance) => instance.slice(0, 6);
// Amber above 60%, red above 85%.
const level = (pct) => (pct > 85 ? 'bad' : pct > 60 ? 'warn' : 'ok');
const LEVEL = { warn: [WarningAmberOutlined, 'high'], bad: [ErrorOutlined, 'very high'] };

/** A share of a limit: the number, a thin bar, and in amber or red also an icon that says so. */
function Meter({ pct, text }) {
    const state = level(pct);
    const [Icon, says] = LEVEL[state] ?? [];
    return (
        <span className={`an-meter an-${state}`}>
            <span>{Icon && <Icon titleAccess={says} />}{text}</span>
            <i aria-hidden="true"><i style={{ width: `${Math.min(100, pct)}%` }} /></i>
        </span>
    );
}

function Status({ health }) {
    const { replicas, database, redis } = health;
    const down = replicas.filter((r) => !r.up);
    const up = replicas.length - down.length;
    const worries = replicas.filter((r) => r.up).flatMap((r) => [
        r.cpu_pct > 60 && `CPU of ${short(r.instance)} at ${num(r.cpu_pct)}%`,
        r.mem_limit_mb && r.rss_mb / r.mem_limit_mb > 0.6 && `memory of ${short(r.instance)} at ${num((r.rss_mb / r.mem_limit_mb) * 100)}%`,
    ]).filter(Boolean);
    const db = (database.connections / database.max_connections) * 100;
    if (db > 60) worries.push(`database connections at ${num(db)}%`);
    if (redis.state !== 'ok') worries.push('Redis does not answer; pages still work, only slower');
    const state = down.length ? 'bad' : worries.length ? 'warn' : 'ok';
    const Icon = { bad: ErrorOutlined, warn: WarningAmberOutlined, ok: CheckCircleOutlined }[state];
    return (
        <div className={`an-status an-${state}`}>
            <Icon aria-hidden="true" />
            <div>
                <p><b>{up} of {plural(replicas.length, 'server copy', 'server copies')} running</b></p>
                {down.map((r) => <p key={r.instance}>{short(r.instance)} is down: no reading for {uptime(r.last_seen_s)}.</p>)}
                {worries.length > 0 && <p>Watch: {worries.join(', ')}.</p>}
            </div>
        </div>
    );
}

function Copies({ replicas }) {
    const live = (r, text) => (r.up ? text : DASH);
    return (
        <Section title="Server copies" sub="The last full minute of each. CPU is of one core. A copy that crashed stays here for 24 hours.">
            <DataTable
                label="Server copies" wide rows={replicas} rowKey={(r) => r.instance}
                columns={[
                    {
                        key: 'i', label: 'Copy',
                        show: (r) => <>{short(r.instance)}<small className={r.up ? '' : 'an-down'}>{r.up ? 'running' : <><ErrorOutlined aria-hidden="true" />down, no reading for {uptime(r.last_seen_s)}</>}</small></>,
                    },
                    { key: 'v', label: 'Version', show: (r) => r.version },
                    { key: 'u', label: 'Up for', show: (r) => uptime(r.uptime_s) },
                    { key: 'c', label: 'CPU', show: (r) => live(r, <Meter pct={r.cpu_pct} text={`${num(r.cpu_pct)}%`} />) },
                    { key: 'm', label: 'Memory', show: (r) => live(r, r.mem_limit_mb ? <Meter pct={(r.rss_mb / r.mem_limit_mb) * 100} text={`${num(r.rss_mb)} of ${mb(r.mem_limit_mb)}`} /> : mb(r.rss_mb)) },
                    { key: 'l', label: 'Event-loop delay', num: true, show: (r) => live(r, `${num(r.event_loop_p99_ms)} ms`) },
                    { key: 'r', label: 'Requests a minute', num: true, show: (r) => live(r, num(r.requests)) },
                    { key: 'e', label: 'Failed a minute', num: true, show: (r) => live(r, num(r.errors_5xx)) },
                    { key: 'p', label: '95% answered in', num: true, show: (r) => live(r, r.p95_ms === null ? DASH : `${num(r.p95_ms)} ms`) },
                ]}
            />
        </Section>
    );
}

const PLOTS = [
    { title: 'CPU, % of one core', unit: '%', series: [{ key: 'cpu_pct_max', label: 'busiest copy', color: 'var(--an-2)' }, { key: 'cpu_pct', label: 'average', color: 'var(--an-1)' }] },
    { title: 'Memory of the fullest copy, MB', unit: ' MB', limit: 'mem_limit_mb', series: [{ key: 'rss_mb', label: 'in use', color: 'var(--an-1)' }] },
    { title: 'Requests a minute', unit: '', series: [{ key: 'requests_per_min', label: 'requests', color: 'var(--an-1)' }] },
    { title: '95% answered in, ms', unit: ' ms', series: [{ key: 'p95_ms', label: 'or faster', color: 'var(--an-1)' }] },
    { title: 'Event-loop delay, ms', unit: ' ms', series: [{ key: 'event_loop_p99_ms', label: 'worst 1%', color: 'var(--an-1)' }] },
    { title: 'Failed requests', unit: '', series: [{ key: 'errors_5xx', label: 'failed', color: 'var(--an-1)' }] },
];

function History({ history }) {
    const [index, setIndex] = useState(null);
    const { points, range } = history;
    if (!points.length) return <Section title="Over time"><Empty title="No readings yet">The first point appears a minute after the server starts.</Empty></Section>;
    const long = range === '7d' || range === '14d';
    const when = (p) => (long ? `${shortDate(istDate(p.at))}, ${clock(p.at)}` : clock(p.at));
    const gaps = points.some((p) => p.minutes === 0);
    return (
        <Section
            title="Over time"
            sub={`One point is ${plural(history.step_minutes, 'minute')}. Point at one chart to read all six.${gaps ? ' Where a line breaks there was no reading.' : ''}`}
            table={(
                <DataTable
                    label="Readings over time" scroll rows={[...points].reverse()} rowKey={(p) => p.at}
                    columns={[
                        { key: 't', label: 'Time', show: when },
                        { key: 'c', label: 'CPU', num: true, show: (p) => (p.cpu_pct === null ? DASH : `${num(p.cpu_pct)}%`) },
                        { key: 'm', label: 'Memory', num: true, show: (p) => mb(p.rss_mb) },
                        { key: 'r', label: 'Requests a minute', num: true, show: (p) => num(p.requests_per_min) },
                        { key: 'p', label: '95% in', num: true, show: (p) => (p.p95_ms === null ? DASH : `${num(p.p95_ms)} ms`) },
                        { key: 'l', label: 'Loop delay', num: true, show: (p) => (p.event_loop_p99_ms === null ? DASH : `${num(p.event_loop_p99_ms)} ms`) },
                        { key: 'e', label: 'Failed', num: true, show: (p) => num(p.errors_5xx) },
                    ]}
                />
            )}
        >
            <div className="an-many">
                {PLOTS.map((plot) => {
                    const limit = plot.limit && points.find((p) => p[plot.limit] !== null)?.[plot.limit];
                    return (
                        <figure key={plot.title}>
                            <figcaption>
                                {plot.title}
                                {plot.series.length > 1 && <Legend items={plot.series.map((s) => ({ label: s.label, color: s.color, kind: 'line' }))} />}
                                {limit && <Legend items={[{ label: `limit ${num(limit)}`, color: 'var(--text-3)', kind: 'dash' }]} />}
                            </figcaption>
                            <LineChart
                                label={plot.title} points={points} series={plot.series} height={156} ticks={3} max={plot.unit === '' ? 4 : 0}
                                limit={limit || undefined} xLabel={(p) => (long ? shortDate(istDate(p.at)) : clock(p.at))} xEvery={78}
                                index={index} onIndex={setIndex} tipTitle={when}
                                tipRows={(p) => plot.series.map((s) => ({ label: s.label, color: s.color, value: p[s.key] === null ? DASH : `${num(p[s.key])}${plot.unit}` }))}
                                tipNote={(p) => (p.minutes === 0 ? 'No reading' : undefined)}
                            />
                        </figure>
                    );
                })}
            </div>
        </Section>
    );
}

function Errors({ errors }) {
    return (
        <Section title="Recent errors" sub="The newest 50. Give the request id to whoever looks at the logs.">
            {errors.length ? (
                <ul className="an-errors">
                    {errors.map((e) => (
                        <li key={e.id}>
                            <div className="an-error-top">
                                <b>{e.route ?? 'Outside a request'}</b>
                                {e.status && <span>{e.status}</span>}
                                {e.count > 1 && <span>{num(e.count)} times</span>}
                                <time dateTime={e.at}>{moment(e.at, TODAY)}</time>
                            </div>
                            <p>{e.message}</p>
                            <small>Copy {short(e.instance)}{e.request_id && <> · request <code>{e.request_id}</code></>}</small>
                        </li>
                    ))}
                </ul>
            ) : <Empty title="No errors" />}
        </Section>
    );
}

export default function Server({ health, history }) {
    const { database: db, redis, replicas } = health;
    return (
        <>
            {replicas.length ? <Status health={health} /> : <Empty title="No readings yet">Each server copy reports once a minute.</Empty>}
            {replicas.length > 0 && <Copies replicas={replicas} />}
            <Section title="Database and cache">
                <Figures
                    items={[
                        { label: 'Database connections', value: `${num(db.connections)} of ${num(db.max_connections)}` },
                        { label: 'Database size', value: mb(db.size_mb) },
                        { label: 'Redis', value: redis.state === 'ok' ? 'Working' : 'No answer' },
                        { label: 'Redis memory', value: mb(redis.used_mb) },
                    ]}
                />
            </Section>
            <History history={history} />
            <Errors errors={health.errors} />
            <Section title="Slow database queries" sub="The slowest of the last 24 hours, in seconds.">
                {db.slow_queries.length ? (
                    <DataTable
                        label="Slow database queries" rows={db.slow_queries}
                        columns={[
                            { key: 'q', label: 'Query', show: (q) => (q.model ? `${q.model}.${q.action}` : q.action) },
                            { key: 'ms', label: 'Took', num: true, show: (q) => `${one(q.ms / 1000)} s` },
                            { key: 'at', label: 'When', show: (q) => moment(q.minute, TODAY) },
                        ]}
                    />
                ) : <Empty title="None" />}
            </Section>
        </>
    );
}
