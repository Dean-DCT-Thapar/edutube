'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import SchoolOutlined from '@mui/icons-material/SchoolOutlined';
import VideoLibraryOutlined from '@mui/icons-material/VideoLibraryOutlined';
import PlayCircleOutlined from '@mui/icons-material/PlayCircleOutlined';
import frontendApi from '@/utils/frontendApiClient';
import { searchHref } from '../shell/nav';
import { suggestionMeta } from './browseText';
import './browse.css';

const ICONS = { teacher: SchoolOutlined, course: VideoLibraryOutlined, lecture: PlayCircleOutlined };
const MIN_LETTERS = 2;
const TYPING_MS = 300;

/**
 * The student search: Enter goes to /browse?q=, and so does a suggestion, with its title.
 * Arrow keys move through the suggestions, Escape closes them. The top bar passes its `inputRef`
 * (for "/") and, as `children`, the key hint.
 */
export default function SearchBox({ inputRef, children }) {
    const router = useRouter();
    const listId = useId();
    const ownRef = useRef(null);
    const input = inputRef ?? ownRef;
    const [query, setQuery] = useState('');
    const [typed, setTyped] = useState(''); // What to suggest for: only what the person typed.
    const [suggestions, setSuggestions] = useState([]);
    const [active, setActive] = useState(-1);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        // On Browse, show the search that is running there.
        const q = new URLSearchParams(window.location.search).get('q');
        if (q && window.location.pathname === '/browse') setQuery(q);
    }, []);

    useEffect(() => {
        const text = typed.trim();
        if (text.length < MIN_LETTERS) {
            setSuggestions([]);
            return undefined;
        }
        let current = true;
        const timer = setTimeout(async () => {
            const data = await frontendApi.quickSearch(text).catch(() => null);
            if (!current) return;
            setSuggestions(data?.suggestions ?? []);
            setActive(-1);
        }, TYPING_MS);
        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [typed]);

    const search = (text) => {
        setQuery(text);
        setTyped('');
        setOpen(false);
        input.current?.blur();
        router.push(searchHref(text));
    };

    const showing = open && suggestions.length > 0;

    const onKeyDown = (event) => {
        if (!showing || event.nativeEvent.isComposing) return;
        const last = suggestions.length - 1;
        if (event.key === 'ArrowDown') setActive(active >= last ? -1 : active + 1);
        else if (event.key === 'ArrowUp') setActive(active < 0 ? last : active - 1);
        else if (event.key === 'Escape') setOpen(false);
        else if (event.key === 'Enter' && active >= 0) search(suggestions[active].title);
        else return;
        event.preventDefault();
    };

    return (
        <form
            className="a-search"
            role="search"
            action="/browse"
            onSubmit={(event) => {
                event.preventDefault();
                search(query);
            }}
        >
            <SearchOutlined aria-hidden="true" />
            <input
                ref={input}
                name="q"
                type="search"
                value={query}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setTyped(event.target.value);
                    setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => setOpen(false)}
                onKeyDown={onKeyDown}
                placeholder="Search courses, lectures and teachers"
                aria-label="Search"
                autoComplete="off"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showing}
                aria-controls={listId}
                aria-activedescendant={showing && active >= 0 ? `${listId}-${active}` : undefined}
            />
            {children}
            <ul
                id={listId}
                role="listbox"
                aria-label="Suggestions"
                className="a-menu a-suggest"
                hidden={!showing}
                // Keeps the focus, so the list is still there for the click.
                onMouseDown={(event) => event.preventDefault()}
            >
                {suggestions.map((suggestion, i) => {
                    const Icon = ICONS[suggestion.type] ?? SearchOutlined;
                    return (
                        <li
                            key={`${suggestion.type}-${suggestion.id}`}
                            id={`${listId}-${i}`}
                            role="option"
                            aria-selected={i === active}
                            onClick={() => search(suggestion.title)}
                        >
                            <Icon aria-hidden="true" />
                            <div>
                                <p className="a-menu-name">{suggestion.title}</p>
                                <p className="a-menu-sub">{suggestionMeta(suggestion)}</p>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </form>
    );
}
