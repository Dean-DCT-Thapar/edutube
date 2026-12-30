'use client';
import { useState } from 'react';
import { barPercent } from './cardText';
import { isMissingFrame } from './thumbSources';
import './cards.css';

/**
 * A 16:9 picture: the first of `sources` that loads, else a grey tile with `label` (the course code).
 * `badge` is the length ("9:52"); `percent` draws the progress bar, from the first bit watched.
 */
export default function Thumb({ sources = [], label, badge, percent = 0 }) {
    const [failed, setFailed] = useState([]);
    const src = sources.find((s) => !failed.includes(s));
    const skip = () => setFailed((list) => [...list, src]);
    const width = barPercent(percent);

    return (
        <div className={width ? 'a-thumb a-progress' : 'a-thumb'}>
            {src ? (
                // eslint-disable-next-line @next/next/no-img-element -- YouTube's frame is already the size we show
                <img
                    key={src}
                    src={src}
                    alt=""
                    loading="lazy"
                    onError={skip}
                    onLoad={(event) => isMissingFrame(src, event.currentTarget.naturalWidth) && skip()}
                />
            ) : (
                <span className="a-tile">{label}</span>
            )}
            {badge && <span className="a-badge">{badge}</span>}
            {/* The card's text says the same, so the bar is only for the eye. */}
            {width > 0 && (
                <span className="a-bar" aria-hidden="true">
                    <i style={{ width: `${width}%` }} />
                </span>
            )}
        </div>
    );
}
