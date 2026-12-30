'use client'
// Admin search: / or Ctrl+K from anywhere. Pages are matched here; the rest is GET /api/admin/search.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import { ADMIN_NAV } from '../../component/shell/nav';
import { adminSearch } from './fixtures/content';
import { TABS } from './tabs';
import { keepTab } from './parts';

const ROLES = { admin: 'Admin', teacher: 'Teacher', student: 'Student' };
// The Server tab takes the place of today's Monitoring page.
const PAGES = [
    ...ADMIN_NAV.groups.flat().filter((p) => p.id !== 'monitoring').map((p) => ({ label: p.label })),
    ...TABS.slice(1).map(([tab, label]) => ({ label: `${label} analytics`, tab })),
];
const join = (...parts) => parts.filter(Boolean).join(' · ');

function groupsFor(query) {
    const q = query.trim().toLowerCase();
    if (!q) return [{ name: 'Pages', items: PAGES.map((p) => ({ title: p.label, page: p })) }];
    const pages = PAGES.filter((p) => p.label.toLowerCase().includes(q)).slice(0, 5);
    const found = q.length < 2 ? null : adminSearch(q);
    return [
        { name: 'Pages', items: pages.map((p) => ({ title: p.label, page: p })) },
        ...(found ? [
            { name: 'Users', items: found.users.map((u) => ({ title: u.name, sub: join(ROLES[u.role], u.email), user: u })) },
            { name: 'Courses', items: found.course_templates.map((c) => ({ title: c.name, sub: c.course_code })) },
            { name: 'Course instances', items: found.course_instances.map((c) => ({ title: join(c.course_name, c.instance_name), sub: join(c.course_code, c.teacher_name, !c.is_active && 'not active') })) },
            { name: 'Lectures', items: found.lectures.map((l) => ({ title: l.title, sub: join(l.course_code, l.course_name) })) },
        ] : []),
    ].filter((g) => g.items.length);
}

/** The matched part of a name, in bold. */
function Marked({ text, q }) {
    const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
    return at < 0 ? text : <>{text.slice(0, at)}<b>{text.slice(at, at + q.length)}</b>{text.slice(at + q.length)}</>;
}

export default function Palette({ initial = '', onClose, onChoose }) {
    const [q, setQ] = useState(initial);
    const [at, setAt] = useState(0);
    const box = useRef(null);
    const input = useRef(null);
    const list = useRef(null);
    const id = useId();
    const groups = useMemo(() => groupsFor(q), [q]);
    const items = groups.flatMap((g) => g.items);
    const text = q.trim();

    useEffect(() => {
        const opener = document.activeElement;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        input.current?.focus();
        return () => {
            document.body.style.overflow = overflow;
            opener?.focus?.();
        };
    }, []);
    useEffect(() => {
        list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }, [at]);

    const onKeyDown = (e) => {
        if (e.key === 'Escape') onClose();
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (items.length) setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length);
        } else if (e.key === 'Enter' && items[at] && e.target === input.current) {
            e.preventDefault();
            onChoose(items[at]);
        } else keepTab(e, box.current);
    };

    let n = -1;
    return (
        <>
            <div className="a-scrim" onClick={onClose} aria-hidden="true" />
            <div className="an-palette" role="dialog" aria-modal="true" aria-label="Search" ref={box} onKeyDown={onKeyDown}>
                <div className="an-palette-top">
                    <SearchOutlined aria-hidden="true" />
                    <input
                        ref={input} type="text" value={q} placeholder="Search pages, people, courses and lectures"
                        role="combobox" aria-expanded="true" aria-controls={`${id}-list`} aria-autocomplete="list" aria-label="Search"
                        aria-activedescendant={items.length ? `${id}-${at}` : undefined} autoComplete="off" spellCheck="false" enterKeyHint="go"
                        onChange={(e) => { setQ(e.target.value); setAt(0); }}
                    />
                    <button type="button" className="an-link" onClick={onClose}>Close</button>
                </div>
                <div className="an-palette-list" role="listbox" aria-label="Results" id={`${id}-list`} ref={list}>
                    {groups.map((g) => (
                        <div key={g.name} role="group" aria-label={g.name}>
                            <div className="an-palette-group" aria-hidden="true">{g.name}</div>
                            {g.items.map((item) => {
                                n += 1;
                                const i = n;
                                return (
                                    <div
                                        key={`${item.title}-${item.sub ?? ''}`} id={`${id}-${i}`} role="option" aria-selected={i === at} className="an-hit"
                                        onPointerMove={() => i !== at && setAt(i)} onClick={() => onChoose(item)}
                                    >
                                        <span><Marked text={item.title} q={text} /></span>
                                        {item.sub && <small><Marked text={item.sub} q={text} /></small>}
                                    </div>
                                );
                            })}
                        </div>
                    ))}
                    {!items.length && <p className="an-palette-none">Nothing found for “{text}”.</p>}
                </div>
                <div className="an-palette-foot">
                    {text.length < 2
                        ? 'Type two letters to search people, courses and lectures.'
                        : <><span><kbd>↑</kbd> <kbd>↓</kbd> to move</span><span><kbd>Enter</kbd> to open</span><span><kbd>Esc</kbd> to close</span></>}
                </div>
            </div>
        </>
    );
}
