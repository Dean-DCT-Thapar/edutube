'use client'
import './palette.css';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import frontendApi from '@/utils/frontendApiClient';
import {
    MAX_QUERY, MIN_QUERY, cleanQuery, createAdminSearch, markParts, moveKey, needsFullLoad, resultGroups,
} from './adminSearch';

const adminSearch = createAdminSearch({
    fetch: (...args) => window.fetch(...args),
    refresh: () => frontendApi.refreshAccessToken(),
});

// A key press drops the last request at once; the next goes out when the typing pauses this long,
// so a fast typist does not use up the backend's searches per minute.
const PAUSE_MS = 150;
// How long opening a lecture waits for its chapter.
const CHAPTER_WAIT_MS = 4000;

const ERRORS = {
    limited: 'Too many searches. Try again in a minute.',
    'signed-out': 'Your login has ended. Log in again to search.',
    failed: 'People, courses and lectures could not be searched.',
};

const FOCUSABLE = 'button:not([disabled]), input:not([disabled])';

/** The backend's answer for `text`: { data, error, loading, retry }; `data` may be the last query's while loading. */
function useAnswer(text) {
    const [answer, setAnswer] = useState({ q: '', data: null, error: null });
    const [attempt, setAttempt] = useState(0);
    const wanted = text.length >= MIN_QUERY;

    useEffect(() => {
        if (!wanted) return undefined;
        const kept = adminSearch.peek(text);
        if (kept) {
            setAnswer({ q: text, data: kept, error: null });
            return undefined;
        }
        const controller = new AbortController();
        const timer = setTimeout(() => {
            adminSearch.search(text, controller.signal).then(
                (data) => !controller.signal.aborted && setAnswer({ q: text, data, error: null }),
                (error) => !controller.signal.aborted && setAnswer({ q: text, data: null, error: error.kind ?? 'failed' }),
            );
        }, PAUSE_MS);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [text, wanted, attempt]);

    const current = answer.q === text;
    return {
        data: answer.data,
        error: wanted && current ? answer.error : null,
        loading: wanted && !current,
        retry: () => {
            setAnswer({ q: '', data: null, error: null });
            setAttempt((n) => n + 1);
        },
    };
}

/** `text` with the part that matches the query in bold. */
function Marked({ text, q }) {
    const [before, match, after] = markParts(text, q);
    return match ? <>{before}<b>{match}</b>{after}</> : before;
}

/**
 * The admin search: a dialog over any admin page that finds a page, person, course or lecture and
 * opens it. AppShell opens it (the top bar's field, "/" or Ctrl/Cmd+K) and renders it only while open.
 */
export default function SearchPalette({ onClose }) {
    const router = useRouter();
    const pathname = usePathname();
    const [query, setQuery] = useState('');
    const [chosenKey, setChosenKey] = useState(null);
    const [opening, setOpening] = useState(false);
    const boxRef = useRef(null);
    const inputRef = useRef(null);
    const listRef = useRef(null);
    const openingRef = useRef(null);
    const id = useId();

    const text = cleanQuery(query);
    const { data, error, loading, retry } = useAnswer(text);
    const groups = useMemo(() => resultGroups(text, data), [text, data]);
    const items = groups.flatMap((group) => group.items);
    // By key, so a row stays selected when an answer adds rows above it.
    const selected = items.find((item) => item.key === chosenKey) ?? items[0];
    const selectedKey = selected?.key;
    const optionId = (key) => `${id}-${key}`;

    // Modal: the page behind does not scroll, and focus goes back to where it was.
    useEffect(() => {
        const opener = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        inputRef.current?.focus();
        return () => {
            document.body.style.overflow = previousOverflow;
            openingRef.current?.abort();
            if (opener && document.contains(opener)) opener.focus();
        };
    }, []);

    useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        const options = [...list.querySelectorAll('[role="option"]')];
        const at = options.findIndex((option) => option.getAttribute('aria-selected') === 'true');
        if (at <= 0) list.scrollTop = 0; // With the first group's heading.
        else options[at].scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }, [selectedKey]);

    const open = async (item) => {
        if (openingRef.current) return;
        const controller = new AbortController();
        openingRef.current = controller;
        let href = item.href;
        if (item.lecture) {
            setOpening(true);
            const timer = setTimeout(() => controller.abort('slow'), CHAPTER_WAIT_MS);
            href = await adminSearch.hrefFor(item, controller.signal);
            clearTimeout(timer);
            // Closed while waiting: stay on this page.
            if (controller.signal.aborted && controller.signal.reason !== 'slow') return;
        }
        onClose();
        if (needsFullLoad(pathname, href)) window.location.assign(href);
        else router.push(href);
    };

    const keepTab = (event) => {
        const stops = [...boxRef.current.querySelectorAll(FOCUSABLE)];
        const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
        if (stops.includes(document.activeElement) && document.activeElement !== edge) return;
        event.preventDefault();
        (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
    };

    const onKeyDown = (event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setChosenKey(moveKey(items, selectedKey, event.key === 'ArrowDown' ? 1 : -1));
        } else if (event.key === 'Enter' && event.target === inputRef.current) {
            event.preventDefault();
            if (selected) open(selected);
        } else if (event.key === 'Tab') {
            keepTab(event);
        }
    };

    // A press beside the buttons and the input keeps the focus in the input.
    const onMouseDown = (event) => {
        if (!event.target.closest('button, input')) event.preventDefault();
    };

    const tryAgain = () => {
        inputRef.current?.focus();
        retry();
    };

    let message = '';
    if (opening) message = 'Opening the lecture…';
    else if (loading) message = 'Searching…';
    else if (error) message = ERRORS[error];
    else if (!items.length) message = `Nothing found for “${text}”.`;

    return (
        <>
            <div className="a-scrim" onClick={onClose} aria-hidden="true" />
            <div
                className="a-palette"
                role="dialog"
                aria-modal="true"
                aria-label="Search"
                ref={boxRef}
                onKeyDown={onKeyDown}
                onMouseDown={onMouseDown}
            >
                <div className="a-palette-top">
                    <SearchOutlined aria-hidden="true" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setChosenKey(null);
                        }}
                        placeholder="Search pages, people, courses and lectures"
                        maxLength={MAX_QUERY}
                        role="combobox"
                        aria-label="Search"
                        aria-expanded={items.length > 0}
                        aria-controls={`${id}-list`}
                        aria-autocomplete="list"
                        aria-activedescendant={selected ? optionId(selectedKey) : undefined}
                        autoComplete="off"
                        spellCheck="false"
                        enterKeyHint="go"
                    />
                    <button type="button" className="a-palette-link" onClick={onClose}>Close</button>
                </div>
                <div className="a-palette-body" ref={listRef}>
                    <div role="listbox" aria-label="Results" id={`${id}-list`}>
                        {groups.map((group) => (
                            <div key={group.name} role="group" aria-label={group.name}>
                                <div className="a-palette-group" aria-hidden="true">{group.name}</div>
                                {group.items.map((item) => (
                                    <div
                                        key={item.key}
                                        id={optionId(item.key)}
                                        role="option"
                                        aria-selected={item.key === selectedKey}
                                        className="a-hit"
                                        onPointerMove={() => item.key !== selectedKey && setChosenKey(item.key)}
                                        onClick={() => open(item)}
                                    >
                                        <span><Marked text={item.title} q={text} /></span>
                                        {item.sub && <small><Marked text={item.sub} q={text} /></small>}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                    <div className="a-palette-note" role="status">
                        {message}
                        {error && !opening && error !== 'signed-out' && (
                            <> <button type="button" className="a-palette-link" onClick={tryAgain}>Try again</button></>
                        )}
                    </div>
                </div>
                <div className="a-palette-foot">
                    {text.length < MIN_QUERY ? (
                        'Type two letters to search people, courses and lectures.'
                    ) : (
                        <>
                            <span><kbd>↑</kbd> <kbd>↓</kbd> to move</span>
                            <span><kbd>Enter</kbd> to open</span>
                            <span><kbd>Esc</kbd> to close</span>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
