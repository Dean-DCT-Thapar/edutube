// When the lecture player saves watch progress, what a save says, and where a lecture reopens.
// Pure: the clock and the sender are passed in, so it is tested without a browser
// (test/watchSaver.test.mjs). VideoDisplay feeds it the player's events and a once-a-second poll.
//
// A save is { lecture_id, progress, current_time, duration? }:
//   progress      percent of the lecture (0-100); the backend keeps the highest one.
//   current_time  the whole second the student is at; the backend saves it as sent (where to resume).
//   duration      the player's length in whole seconds, when known (fills an unknown lecture length).

/** While playing, a save this often. */
export const SAVE_EVERY_MS = 15_000;
/** A saved second below this reopens at the start. */
export const RESUME_MIN_SECONDS = 5;
/** A saved second in the last part of the lecture (this fraction of its length) reopens at the start. */
export const RESUME_END_FRACTION = 0.05;

const finite = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};

/**
 * The second to open a lecture at, from its saved `current_time` and its length (0 or missing
 * when unknown): the saved second, or 0 when that is in the first RESUME_MIN_SECONDS or in the
 * last RESUME_END_FRACTION of the length.
 */
export function resumeSecond(savedSecond, length) {
    const second = finite(savedSecond);
    if (second === null || second < RESUME_MIN_SECONDS) return 0;
    const total = finite(length);
    if (total !== null && total > 0 && second >= total * (1 - RESUME_END_FRACTION)) return 0;
    return Math.floor(second);
}

/**
 * A saver for one player. `send(payload, { reason, keepalive })` returns a promise; when it
 * rejects with status 401 (signed out) saving stops. `signedIn: false` (a guest) sends nothing.
 *
 * - setLecture(id): the player shows another lecture. The previous one is saved first, at its
 *   last known second (its player may already be gone).
 * - observe(second, length): where the player is (the poll calls it through tick()).
 * - play / pause / end: the player's state changes. Pause and end save at once.
 * - tick(second, length): the once-a-second poll; saves every SAVE_EVERY_MS while playing.
 * - flush(reason, { keepalive }): save now (tab hidden, page closed, player unmounted).
 */
export function createWatchSaver({ send, now = () => Date.now(), signedIn = true, everyMs = SAVE_EVERY_MS }) {
    let lectureId = null;
    let known = null; // { second, length } for lectureId
    let playing = false;
    let lastSaveAt = 0;
    let lastKey = null; // what the last save sent, to skip an identical one
    let savedThisLecture = false;

    const saver = {
        get signedIn() {
            return signedIn;
        },
        setSignedIn(value) {
            signedIn = Boolean(value);
        },
        setLecture(id) {
            const next = id ?? null;
            if (next === lectureId) return;
            save('change');
            lectureId = next;
            known = null;
            playing = false;
            savedThisLecture = false;
        },
        observe(second, length) {
            const s = finite(second);
            if (s === null || s < 0) return;
            const l = finite(length);
            known = { second: s, length: l !== null && l > 0 ? l : known?.length ?? 0 };
        },
        play(second, length) {
            saver.observe(second, length);
            if (!playing) {
                playing = true;
                lastSaveAt = now();
            }
        },
        pause(second, length) {
            saver.observe(second, length);
            playing = false;
            save('pause');
        },
        end(length) {
            const l = finite(length) ?? 0;
            const total = l > 0 ? l : known?.length ?? 0;
            playing = false;
            if (total > 0) known = { second: total, length: total };
            save('end', { ended: true });
        },
        tick(second, length) {
            saver.observe(second, length);
            if (playing && now() - lastSaveAt >= everyMs) save('interval');
        },
        flush(reason = 'flush', { keepalive = false } = {}) {
            save(reason, { keepalive });
        },
    };

    function save(reason, { keepalive = false, ended = false } = {}) {
        if (reason === 'interval' || ended) lastSaveAt = now();
        if (!signedIn || lectureId === null || !known) return;
        const length = known.length > 0 ? Math.round(known.length) : 0;
        const second = ended && length ? length : Math.floor(known.second);
        // Opened and left before playing: keep the second saved earlier.
        if (second === 0 && !savedThisLecture) return;
        const progress = ended ? 100 : length ? Math.min(100, Math.round((known.second / known.length) * 100)) : 0;
        const payload = { lecture_id: lectureId, progress, current_time: second };
        if (length) payload.duration = length;

        const key = `${lectureId}:${second}:${progress}`;
        if (key === lastKey) return;
        lastKey = key;
        lastSaveAt = now();
        savedThisLecture = true;

        let pending;
        try {
            pending = Promise.resolve(send(payload, { reason, keepalive }));
        } catch (error) {
            pending = Promise.reject(error);
        }
        pending.catch((error) => {
            if (error?.status === 401) signedIn = false;
            // Not saved: let the next save of this second go through.
            if (lastKey === key) lastKey = null;
        });
    }

    return saver;
}
