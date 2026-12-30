'use client'
import { useState } from 'react';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import { Sheet } from './parts';
import { PERIODS, SETTINGS } from './fixtures/usage';
import { istDate, shortDate, spanText } from './dates';

const KIND = { semester: 'Semester', exam_week: 'Exam week' };

/** Who may see insights, and the dates of semesters and exam weeks. Changes stay in this mockup. */
export default function Settings({ onClose }) {
    const [on, setOn] = useState(SETTINGS.teachers_can_view);
    const [periods, setPeriods] = useState(PERIODS.periods);
    const [draft, setDraft] = useState(null);
    const set = (key) => (e) => setDraft({ ...draft, [key]: e.target.value });
    const ready = draft && draft.label.trim() && draft.starts_on && draft.ends_on && draft.starts_on <= draft.ends_on;
    return (
        <Sheet title="Analytics settings" onClose={onClose}>
            <label className="an-switch">
                <span>
                    <b>Teachers can see insights</b>
                    <small>Each teacher sees totals for their own courses, never single students. Groups of fewer than 5 are hidden.</small>
                    <small>Last changed on {shortDate(istDate(SETTINGS.updated_at), true)} by {SETTINGS.updated_by.name}.</small>
                </span>
                <input type="checkbox" role="switch" checked={on} onChange={(e) => setOn(e.target.checked)} />
            </label>
            <div className="an-sheet-part">
                <h3>Semesters and exam weeks</h3>
                <p className="an-sub">They fill the list of days to choose from and mark exam weeks in the charts.</p>
                <ul className="an-dates">
                    {periods.map((p) => (
                        <li key={p.id}>
                            <span><b>{p.label}</b><small>{KIND[p.kind]} · {spanText(p.starts_on, p.ends_on)}</small></span>
                            <button type="button" className="a-icon-btn" aria-label={`Remove ${p.label}`} onClick={() => setPeriods(periods.filter((x) => x !== p))}><DeleteOutlined aria-hidden="true" /></button>
                        </li>
                    ))}
                </ul>
                {draft ? (
                    <form
                        className="an-form"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (!ready) return;
                            setPeriods([...periods, { ...draft, id: `new-${periods.length}` }]);
                            setDraft(null);
                        }}
                    >
                        <label>Kind<select value={draft.kind} onChange={set('kind')}><option value="exam_week">Exam week</option><option value="semester">Semester</option></select></label>
                        <label>Name<input type="text" value={draft.label} maxLength={80} onChange={set('label')} placeholder="Mid-sems" /></label>
                        <label>First day<input type="date" value={draft.starts_on} onChange={set('starts_on')} /></label>
                        <label>Last day<input type="date" value={draft.ends_on} onChange={set('ends_on')} /></label>
                        <div className="an-form-acts">
                            <button type="submit" className="a-btn a-btn-primary a-btn-sm" disabled={!ready}>Add</button>
                            <button type="button" className="a-btn a-btn-secondary a-btn-sm" onClick={() => setDraft(null)}>Cancel</button>
                        </div>
                    </form>
                ) : (
                    <button type="button" className="a-btn a-btn-secondary a-btn-sm" onClick={() => setDraft({ kind: 'exam_week', label: '', starts_on: '', ends_on: '' })}>Add dates</button>
                )}
            </div>
        </Sheet>
    );
}
