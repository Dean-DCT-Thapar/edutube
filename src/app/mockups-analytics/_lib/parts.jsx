'use client'
// The small pieces the views share. No cards: figures and sections are set apart by hairlines.
import { useEffect, useId, useRef, useState } from 'react';
import CloseOutlined from '@mui/icons-material/CloseOutlined';
import ExpandMoreOutlined from '@mui/icons-material/ExpandMoreOutlined';
import { change, num } from './format';
import { shortDate } from './dates';
import { DropOffChart } from './charts';

const cx = (...names) => names.filter(Boolean).join(' ');

/** A plain row of numbers with thin dividers. `items`: { label, value (text), of ({ value, previous }), note }. */
export function Figures({ items, wide = items.length }) {
    return (
        <dl className="an-figs" style={{ '--n': wide }}>
            {items.map((item) => {
                const c = change(item.of);
                return (
                    <div key={item.label}>
                        <dt>{item.label}</dt>
                        <dd className="an-fig">{item.value ?? num(item.of?.value)}</dd>
                        {c && (
                            <dd className="an-delta">
                                {c.way === 'same' ? 'same as ' : `${c.way === 'up' ? '↑' : '↓'} ${c.text} from `}
                                {(item.format ?? num)(item.of.previous)}{item.than && ` ${item.than}`}
                            </dd>
                        )}
                        {item.note && <dd className="an-delta">{item.note}</dd>}
                    </div>
                );
            })}
        </dl>
    );
}

/**
 * A titled part of the page. `sub` says in words what the chart shows. With `table`, a button swaps
 * the chart for its numbers.
 */
export function Section({ title, sub, actions, table, children, className }) {
    const id = useId();
    const [asTable, setAsTable] = useState(false);
    return (
        <section className={cx('an-sec', className)} aria-labelledby={id}>
            <div className="an-sec-head">
                <h2 id={id}>{title}</h2>
                {(actions || table) && (
                    <div className="an-sec-acts">
                        {actions}
                        {table && (
                            <button type="button" className="an-link" aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}>
                                {asTable ? 'Show chart' : 'Show table'}
                            </button>
                        )}
                    </div>
                )}
            </div>
            {sub && <p className="an-sub">{sub}</p>}
            {asTable ? table : children}
        </section>
    );
}

/**
 * A table that becomes one block per row on a phone: the first column is the block's heading, the
 * others follow as "label value". `columns`: { key, label, num, show(row) }. `scroll` limits the height.
 */
export function DataTable({ label, columns, rows, rowKey = (_, i) => i, scroll = false, wide = false }) {
    return (
        <div className={cx('an-table-box', scroll && 'an-scroll')} tabIndex={scroll ? 0 : undefined} role={scroll ? 'region' : undefined} aria-label={scroll ? label : undefined}>
            <table className={cx('an-table', wide && 'an-wide')}>
                <caption className="an-hide">{label}</caption>
                <thead>
                    <tr>{columns.map((c) => <th key={c.key} scope="col" className={c.num ? 'an-num' : undefined}>{c.label}</th>)}</tr>
                </thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={rowKey(row, i)}>
                            {columns.map((c, k) => {
                                const Cell = k === 0 ? 'th' : 'td';
                                return (
                                    <Cell key={c.key} scope={k === 0 ? 'row' : undefined} className={c.num ? 'an-num' : undefined}>
                                        {k > 0 && <span className="an-cell-label" aria-hidden="true">{c.label} </span>}
                                        {c.show ? c.show(row) : row[c.key]}
                                    </Cell>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/** A few choices side by side. `options`: [value, label]. */
export function Segmented({ label, options, value, onChange }) {
    return (
        <div className="an-seg" role="group" aria-label={label}>
            {options.map(([v, text]) => (
                <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>
            ))}
        </div>
    );
}

export function Legend({ items }) {
    return (
        <ul className="an-legend">
            {items.map((i) => <li key={i.label}><i className={i.kind && `an-key-${i.kind}`} style={{ '--c': i.color }} />{i.label}</li>)}
        </ul>
    );
}

/** Nothing to show, and why. */
export function Empty({ title, children }) {
    return (
        <div className="an-empty">
            <p><b>{title}</b></p>
            {children && <p>{children}</p>}
        </div>
    );
}
export function NoData({ startedOn }) {
    return (
        <Empty title="No data yet">
            {startedOn
                ? `Recording started on ${shortDate(startedOn, true)}. Numbers appear here a few minutes after students begin to use EduTube.`
                : 'Recording has not started.'}
        </Empty>
    );
}

/**
 * Names ranked by a number, each with a bar as long as its share of the largest.
 * `onOpen(row)` makes the rows buttons; the open one shows `detail` below itself.
 */
export function Ranked({ rows, value, format, name, sub, openId, onOpen, detail }) {
    const max = Math.max(1, ...rows.map((r) => value(r) ?? 0));
    return (
        <ol className="an-rank">
            {rows.map((row) => {
                const open = onOpen && openId === row.id;
                const body = (
                    <>
                        <span className="an-rank-name">{name(row)}</span>
                        <span className="an-rank-value">{format(value(row))}</span>
                        <span className="an-rank-sub">{sub(row)}</span>
                        <span className="an-rank-bar" aria-hidden="true"><i style={{ width: `${((value(row) ?? 0) / max) * 100}%` }} /></span>
                    </>
                );
                return (
                    <li key={row.id}>
                        {onOpen ? (
                            <button type="button" className="an-rank-row an-rank-open" aria-expanded={open} onClick={() => onOpen(open ? null : row.id)}>
                                {body}
                                <ExpandMoreOutlined className="an-chev" aria-hidden="true" />
                            </button>
                        ) : <div className="an-rank-row">{body}</div>}
                        {open && <div className="an-rank-detail">{detail(row)}</div>}
                    </li>
                );
            })}
        </ol>
    );
}

/** Where students stopped watching one lecture, with the largest drop put into words. */
export function DropOff({ data }) {
    if (!data) return <Empty title="This lecture could not be found" />;
    const { lecture, plays, stops } = data.drop_off;
    if (!stops) return <Empty title="Fewer than 5 students watched this lecture" />;
    const inside = stops.slice(1, -1);
    const at = inside.indexOf(Math.max(...inside)) + 1;
    const finished = Math.round((stops[19] / plays) * 100);
    return (
        <>
            <p className="an-sub">
                {finished}% of {num(plays)} viewings reached the last 5% of the video. After the start, most stopped {at * 5}–{(at + 1) * 5}% of the way in.
            </p>
            <DropOffChart stops={stops} plays={plays} title={lecture.title} />
            <p className="an-foot">Across: how far into the video. Up: viewings still running.</p>
        </>
    );
}

/** A panel from the right edge (the whole screen on a phone). Modal: Escape closes, Tab stays inside. */
export function Sheet({ title, onClose, children }) {
    const ref = useRef(null);
    const id = useId();
    const close = useRef(onClose);
    close.current = onClose;
    useEffect(() => {
        const opener = document.activeElement;
        const sheet = ref.current;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        sheet.focus();
        const onKey = (e) => {
            if (e.key === 'Escape') close.current();
            else keepTab(e, sheet);
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
            opener?.focus?.();
        };
    }, []);
    return (
        <>
            <div className="a-scrim" onClick={onClose} aria-hidden="true" />
            <div className="an-sheet" role="dialog" aria-modal="true" aria-labelledby={id} ref={ref} tabIndex={-1}>
                <div className="an-sheet-head">
                    <h2 id={id}>{title}</h2>
                    <button type="button" className="a-icon-btn" aria-label="Close" onClick={onClose}><CloseOutlined aria-hidden="true" /></button>
                </div>
                {children}
            </div>
        </>
    );
}

export function keepTab(event, box) {
    if (event.key !== 'Tab') return;
    const items = [...box.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select')].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const edge = event.shiftKey ? items[0] : items[items.length - 1];
    if (document.activeElement !== edge && box.contains(document.activeElement) && document.activeElement !== box) return;
    event.preventDefault();
    (event.shiftKey ? items[items.length - 1] : items[0]).focus();
}

/** Closes a menu on Escape, or on a click or focus outside `ref`. */
export function useDismiss(open, ref, close) {
    const latest = useRef(close);
    latest.current = close;
    useEffect(() => {
        if (!open) return undefined;
        const outside = (e) => {
            if (!ref.current?.contains(e.target)) latest.current(false);
        };
        const onKey = (e) => e.key === 'Escape' && latest.current(true);
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('pointerdown', outside);
            document.removeEventListener('focusin', outside);
            document.removeEventListener('keydown', onKey);
        };
    }, [open, ref]);
}
