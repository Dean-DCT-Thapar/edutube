// The player's saver (src/utils/watchSaver.js): when progress is saved, what a save sends, and
// the second a lecture reopens at. Pure: a fake clock and a recording sender, no browser.
import './helpers/register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    SAVE_EVERY_MS,
    RESUME_MIN_SECONDS,
    RESUME_END_FRACTION,
    createWatchSaver,
    resumeSecond,
} from '../src/utils/watchSaver.js';

const LENGTH = 600; // a 10-minute lecture

/** A saver on a fake clock; `sent` collects [payload, options] per save. */
function setup({ signedIn, fail } = {}) {
    const clock = { now: 1_000_000 };
    const sent = [];
    const saver = createWatchSaver({
        now: () => clock.now,
        send: (payload, options) => {
            sent.push([payload, options]);
            return fail ? Promise.reject(fail) : Promise.resolve({ status: 200 });
        },
        signedIn,
    });
    /** Plays for `ms`, ticking once a second the way the player's poll does. */
    const playFor = (from, ms) => {
        let t = from;
        for (let elapsed = 0; elapsed < ms; elapsed += 1000) {
            clock.now += 1000;
            t += 1;
            saver.tick(t, LENGTH);
        }
        return t;
    };
    return { clock, sent, saver, playFor, payloads: () => sent.map(([p]) => p) };
}

test('while playing it saves every SAVE_EVERY_MS, with the second, progress and length', () => {
    const { saver, playFor, payloads } = setup();
    saver.setLecture(7);
    saver.play(100, LENGTH);
    playFor(100, SAVE_EVERY_MS - 1000);
    assert.equal(payloads().length, 0, 'nothing before the interval');
    playFor(100 + SAVE_EVERY_MS / 1000 - 1, 1000);
    const first = { lecture_id: 7, progress: Math.round(((100 + SAVE_EVERY_MS / 1000) / LENGTH) * 100), current_time: 100 + SAVE_EVERY_MS / 1000, duration: LENGTH };
    assert.deepEqual(payloads(), [first]);
    playFor(first.current_time, SAVE_EVERY_MS);
    assert.equal(payloads().length, 2);
    assert.equal(payloads()[1].current_time, first.current_time + SAVE_EVERY_MS / 1000);
});

test('no interval saves while paused', () => {
    const { saver, playFor, payloads } = setup();
    saver.setLecture(7);
    saver.play(100, LENGTH);
    saver.pause(101, LENGTH);
    const before = payloads().length;
    playFor(101, SAVE_EVERY_MS * 3);
    assert.equal(payloads().length, before);
});

test('pause saves at once', () => {
    const { saver, payloads } = setup();
    saver.setLecture(7);
    saver.play(100, LENGTH);
    saver.pause(123.7, LENGTH);
    assert.deepEqual(payloads(), [{ lecture_id: 7, progress: 21, current_time: 123, duration: LENGTH }]);
});

test('end saves at once with progress 100 and the length as the second', () => {
    const { saver, payloads } = setup();
    saver.setLecture(7);
    saver.play(590, LENGTH);
    saver.end(599.6);
    assert.deepEqual(payloads(), [{ lecture_id: 7, progress: 100, current_time: 600, duration: 600 }]);
});

test('tab hidden or closed: flush saves the last known second, with keepalive', () => {
    const { saver, sent } = setup();
    saver.setLecture(7);
    saver.play(100, LENGTH);
    saver.observe(140.2, LENGTH);
    saver.flush('hidden', { keepalive: true });
    assert.equal(sent.length, 1);
    assert.equal(sent[0][0].current_time, 140);
    assert.equal(sent[0][1].keepalive, true);
    assert.equal(sent[0][1].reason, 'hidden');
});

test('a save identical to the last one (same lecture, same second) is skipped', () => {
    const { saver, payloads } = setup();
    saver.setLecture(7);
    saver.pause(50.1, LENGTH);
    saver.flush('hidden', { keepalive: true }); // hidden, then pagehide, at the same second
    saver.observe(50.9, LENGTH);
    saver.flush('pagehide', { keepalive: true });
    assert.equal(payloads().length, 1);
    saver.observe(51.2, LENGTH);
    saver.flush('pagehide', { keepalive: true });
    assert.equal(payloads().length, 2, 'a new second is saved');
});

test('a failed save is not remembered, so the next one retries the same second', async () => {
    const { saver, sent } = setup({ fail: Object.assign(new Error('offline'), { status: 502 }) });
    saver.setLecture(7);
    saver.pause(50, LENGTH);
    await new Promise((r) => setImmediate(r));
    saver.flush('pagehide', { keepalive: true });
    assert.equal(sent.length, 2);
});

test('lecture change saves the OLD lecture at its last known second', () => {
    const { saver, payloads } = setup();
    saver.setLecture(7);
    saver.play(100, LENGTH);
    saver.observe(222, LENGTH); // the last poll; the old player may already be gone
    saver.setLecture(8);
    assert.deepEqual(payloads(), [{ lecture_id: 7, progress: 37, current_time: 222, duration: LENGTH }]);
    // The new lecture starts with nothing known: nothing to save until it plays.
    saver.flush('hidden', { keepalive: true });
    assert.equal(payloads().length, 1);
    saver.pause(3, 300);
    assert.deepEqual(payloads()[1], { lecture_id: 8, progress: 1, current_time: 3, duration: 300 });
});

test('a lecture opened and left without playing saves nothing (the saved second is kept)', () => {
    const { saver, payloads } = setup();
    saver.setLecture(7);
    saver.observe(0, LENGTH);
    saver.flush('unmount');
    saver.setLecture(8);
    assert.equal(payloads().length, 0);
});

test('an unknown length sends progress 0 and no duration', () => {
    const { saver, payloads } = setup();
    saver.setLecture(7);
    saver.pause(42, 0);
    assert.deepEqual(payloads(), [{ lecture_id: 7, progress: 0, current_time: 42 }]);
});

test('guests: nothing is ever sent', () => {
    const { saver, playFor, payloads } = setup({ signedIn: false });
    saver.setLecture(7);
    saver.play(10, LENGTH);
    playFor(10, SAVE_EVERY_MS * 2);
    saver.pause(40, LENGTH);
    saver.end(LENGTH);
    saver.flush('pagehide', { keepalive: true });
    saver.setLecture(8);
    assert.equal(payloads().length, 0);
});

test('a signed-out answer (401) stops saving', async () => {
    const { saver, sent } = setup({ fail: Object.assign(new Error('No token found'), { status: 401 }) });
    saver.setLecture(7);
    saver.pause(50, LENGTH);
    await new Promise((r) => setImmediate(r));
    saver.pause(60, LENGTH);
    saver.end(LENGTH);
    assert.equal(sent.length, 1);
    assert.equal(saver.signedIn, false);
});

test('resumeSecond: the saved second, except in the first seconds or the last part', () => {
    assert.equal(RESUME_MIN_SECONDS, 5);
    assert.equal(RESUME_END_FRACTION, 0.05);
    const lastPartStarts = LENGTH * (1 - RESUME_END_FRACTION); // 570
    assert.equal(resumeSecond(0, LENGTH), 0);
    assert.equal(resumeSecond(RESUME_MIN_SECONDS - 0.5, LENGTH), 0);
    assert.equal(resumeSecond(RESUME_MIN_SECONDS, LENGTH), RESUME_MIN_SECONDS);
    assert.equal(resumeSecond(90, LENGTH), 90);
    assert.equal(resumeSecond(lastPartStarts - 1, LENGTH), lastPartStarts - 1);
    assert.equal(resumeSecond(lastPartStarts, LENGTH), 0);
    assert.equal(resumeSecond(LENGTH, LENGTH), 0);
    assert.equal(resumeSecond(LENGTH + 30, LENGTH), 0);
    assert.equal(resumeSecond(90.8, LENGTH), 90, 'whole seconds');
});

test('resumeSecond: with an unknown length only the first-seconds rule applies', () => {
    assert.equal(resumeSecond(90, 0), 90);
    assert.equal(resumeSecond(3, 0), 0);
    assert.equal(resumeSecond(undefined, LENGTH), 0);
    assert.equal(resumeSecond('abc', LENGTH), 0);
});
