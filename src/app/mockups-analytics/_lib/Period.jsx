'use client'
import { useRef, useState } from 'react';
import CheckOutlined from '@mui/icons-material/CheckOutlined';
import ExpandMoreOutlined from '@mui/icons-material/ExpandMoreOutlined';
import { PERIODS, TODAY } from './fixtures/usage';
import { addDays, daysBetween, isDate, shortDate, spanText } from './dates';
import { useDismiss } from './parts';

const saved = (id) => PERIODS.periods.find((p) => String(p.id) === id);
const examWeeks = PERIODS.periods.filter((p) => p.kind === 'exam_week');
const semester = PERIODS.current_semester;
/** The API takes at most this many days. */
const MAX_DAYS = 400;

/** The days the address asks for: ?period=7|30|p<id>, or ?period=custom&from=…&to=…. */
export function readPeriod(params) {
    const value = params.get('period') ?? '30';
    const from = params.get('from');
    const to = params.get('to');
    if (value === 'custom' && isDate(from) && isDate(to) && from <= to && from <= TODAY && daysBetween(from, to) <= MAX_DAYS) {
        return { value, from, to, period: null, label: spanText(from, to) };
    }
    const p = value.startsWith('p') ? saved(value.slice(1)) : null;
    if (p) return { value, from: p.starts_on, to: p.ends_on, period: p, label: p.kind === 'semester' ? 'This semester' : p.label };
    const days = value === '7' ? 7 : 30;
    return { value: String(days), from: addDays(TODAY, 1 - days), to: TODAY, period: null, label: `Last ${days} days` };
}

/** What the numbers cover, in a sentence. */
export function RangeBar({ data, compared = false, picker, children }) {
    const { range, previous_range: prev } = data;
    const allEstimated = range.estimated?.from === range.from && range.estimated?.to === range.to;
    return (
        <div className="an-bar">
            {picker}
            <p className="an-range">
                <b>{spanText(range.from, range.to)}</b>
                {compared && <>, compared with {spanText(prev.from, prev.to, prev.from.slice(0, 4) !== range.from.slice(0, 4))}</>}.
                {range.estimated && (
                    <> {allEstimated ? 'All of it' : spanText(range.estimated.from, range.estimated.to, false)} is estimated from watch history; watch time and visits are recorded from {shortDate(data.visits_from)}.</>
                )}
            </p>
            {children}
        </div>
    );
}

export default function PeriodPicker({ now, onPick, onEdit }) {
    const [open, setOpen] = useState(false);
    const [custom, setCustom] = useState(null);
    const box = useRef(null);
    const button = useRef(null);
    const close = (focus) => {
        setOpen(false);
        setCustom(null);
        if (focus) button.current?.focus();
    };
    useDismiss(open, box, close);

    const choose = (next) => {
        onPick(next);
        close(true);
    };
    const option = (value, label, dates) => (
        <button type="button" key={value} className="an-opt" aria-pressed={now.value === value} onClick={() => choose({ period: value, from: null, to: null })}>
            <span>{label}</span>
            {dates && <small>{dates}</small>}
            {now.value === value && <CheckOutlined aria-hidden="true" />}
        </button>
    );
    const wrong = custom && (
        !isDate(custom.from) || !isDate(custom.to) ? 'Choose both dates.'
            : custom.from > custom.to ? 'The first day is after the last one.'
                : custom.from > TODAY ? 'These days are still to come.'
                    : daysBetween(custom.from, custom.to) > MAX_DAYS ? `Choose at most ${MAX_DAYS} days.` : null
    );

    return (
        <div className="an-period" ref={box}>
            <button ref={button} type="button" className="a-btn a-btn-secondary" aria-expanded={open} aria-haspopup="dialog" onClick={() => (open ? close() : setOpen(true))}>
                {now.label}
                <ExpandMoreOutlined aria-hidden="true" />
            </button>
            {open && (
                <div className="an-menu" role="dialog" aria-label="Choose the days">
                    {option('7', 'Last 7 days')}
                    {option('30', 'Last 30 days')}
                    {option(`p${semester.id}`, 'This semester', `since ${shortDate(semester.starts_on)}`)}
                    <div className="an-menu-label">Exam weeks</div>
                    {examWeeks.map((p) => option(`p${p.id}`, p.label, spanText(p.starts_on, p.ends_on, false)))}
                    <div className="an-menu-sep" />
                    <button type="button" className="an-opt" aria-expanded={custom !== null} aria-pressed={now.value === 'custom'} onClick={() => setCustom(custom ? null : { from: now.from, to: now.to < TODAY ? now.to : TODAY })}>
                        <span>Custom dates</span>
                        {now.value === 'custom' && !custom && <CheckOutlined aria-hidden="true" />}
                    </button>
                    {custom && (
                        <form
                            className="an-custom"
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (!wrong) choose({ period: 'custom', ...custom });
                            }}
                        >
                            <label>From<input type="date" value={custom.from} max={TODAY} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /></label>
                            <label>To<input type="date" value={custom.to} max={TODAY} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></label>
                            {wrong && <p role="alert">{wrong}</p>}
                            <button type="submit" className="a-btn a-btn-primary a-btn-sm" disabled={Boolean(wrong)}>Show these days</button>
                        </form>
                    )}
                    {onEdit && (
                        <>
                            <div className="an-menu-sep" />
                            <button type="button" className="an-opt an-opt-quiet" onClick={() => { close(); onEdit(); }}>Edit semesters and exam weeks</button>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
