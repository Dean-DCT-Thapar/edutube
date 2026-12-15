import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    DEFAULT_PERIOD, busiestLabel, chartGeometry, formatCount, formatDay, formatHour, formatRange, hasActivity, heatLevel,
    heatmapGrid, nearestIndex, niceMax, normalizePeriod, percentOf, shortHour,
} from '../src/app/admin-dashboard/analytics/analytics.js';
import { analyticsFixture, emptyAnalyticsFixture } from './fixtures/adminAnalytics.mjs';

test('only the three periods are asked for', () => {
    assert.equal(normalizePeriod('7d'), '7d');
    assert.equal(normalizePeriod('90d'), '90d');
    assert.equal(normalizePeriod('1y'), DEFAULT_PERIOD);
    assert.equal(normalizePeriod(undefined), '30d');
});

test('hours read as clock hours', () => {
    assert.equal(formatHour(0), '12 am');
    assert.equal(formatHour(9), '9 am');
    assert.equal(formatHour(12), '12 pm');
    assert.equal(formatHour(19), '7 pm');
    assert.equal(formatHour(24), '');
    assert.equal(shortHour(15), '3p');
    assert.equal(shortHour(0), '12a');
});

test('days and ranges', () => {
    assert.equal(formatDay('2026-12-03'), '3 Dec');
    assert.equal(formatDay('nope'), '');
    // 15 Nov 00:00 to 14 Dec 23:59 India time.
    assert.equal(formatRange('2026-11-14T18:30:00.000Z', '2026-12-14T18:29:59.000Z'), '15 Nov – 14 Dec 2026');
    assert.equal(formatRange('2025-12-20T18:30:00.000Z', '2026-01-05T18:29:59.000Z'), '21 Dec 2025 – 5 Jan 2026');
    assert.equal(formatRange('', 'x'), '');
    assert.equal(formatRange('2026-09-15T18:30:00.000Z', '2026-12-14T18:29:59.000Z'), '16 Sep – 14 Dec 2026');
});

test('counts and shares', () => {
    assert.equal(formatCount(1234), '1,234');
    assert.equal(formatCount(undefined), '0');
    assert.equal(percentOf(30, 240), '13%');
    assert.equal(percentOf(3, 0), '');
});

test('a period with no sign-ins or watches has no activity', () => {
    assert.equal(hasActivity(analyticsFixture('30d')), true);
    assert.equal(hasActivity(emptyAnalyticsFixture('7d')), false);
    assert.equal(hasActivity(null), false);
});

test('the y axis tops out at a round number', () => {
    assert.equal(niceMax(0), 4);
    assert.equal(niceMax(7), 8);
    assert.equal(niceMax(43), 60);
    assert.equal(niceMax(118), 120);
    assert.equal(niceMax(240), 240);
    assert.equal(niceMax(241), 320);
    for (const n of [1, 9, 55, 333, 4321]) assert.ok(Number.isInteger(niceMax(n) / 4) && niceMax(n) >= n, String(n));
});

test('chart geometry spans the plot and labels the last day', () => {
    const daily = analyticsFixture('30d').daily;
    const geo = chartGeometry(daily, [{ key: 'active_students' }, { key: 'sign_ins' }], { width: 600, height: 200 });
    assert.equal(geo.xs.length, 30);
    assert.equal(geo.xs[0], geo.plot.left);
    assert.equal(geo.xs[29], geo.plot.right);
    assert.equal(geo.paths.length, 2);
    assert.ok(geo.paths[0].d.startsWith('M'));
    assert.equal(geo.labels.at(-1).index, 29);
    assert.equal(geo.labels.at(-1).text, '14 Dec');
    for (const p of geo.paths.flatMap((s) => s.points)) {
        assert.ok(p.y >= geo.plot.top && p.y <= geo.plot.bottom);
    }
    assert.equal(geo.ticks[0].value, 0);
    assert.equal(geo.ticks.at(-1).value, geo.yMax);
});

test('chart geometry survives one day and no days', () => {
    const one = chartGeometry([{ date: '2026-12-14', a: 3 }], [{ key: 'a' }], { width: 300, height: 150 });
    assert.equal(one.xs.length, 1);
    const none = chartGeometry([], [{ key: 'a' }], { width: 300, height: 150 });
    assert.deepEqual(none.xs, []);
    assert.equal(nearestIndex(none.xs, 10), -1);
    assert.equal(nearestIndex([10, 20, 30], 24), 1);
});

test('the heatmap fills 7 x 24 and ignores bad cells', () => {
    const { rows, max } = heatmapGrid([
        { weekday: 2, hour: 19, count: 12 },
        { weekday: 0, hour: 9, count: 3 },
        { weekday: 7, hour: 1, count: 99 },
        { weekday: 1, hour: 24, count: 99 },
    ]);
    assert.equal(rows.length, 7);
    assert.ok(rows.every((r) => r.length === 24));
    assert.equal(rows[2][19], 12);
    assert.equal(max, 12);
    assert.equal(heatmapGrid(undefined).max, 0);
});

test('heat levels: none, then four steps up to the busiest hour', () => {
    assert.equal(heatLevel(0, 10), 0);
    assert.equal(heatLevel(1, 10), 1);
    assert.equal(heatLevel(5, 10), 2);
    assert.equal(heatLevel(10, 10), 4);
    assert.equal(heatLevel(3, 0), 0);
});

test('busiest reads as a day and an hour, or nothing without activity', () => {
    assert.equal(busiestLabel({ weekday: 2, hour: 19 }, 12), 'Wednesday, 7 pm – 8 pm');
    assert.equal(busiestLabel({ weekday: 6, hour: 23 }, 1), 'Sunday, 11 pm – 12 am');
    assert.equal(busiestLabel({ weekday: 0, hour: 0 }, 0), '');
    assert.equal(busiestLabel(null, 5), '');
});

test('the fixture keeps the contract shape', () => {
    for (const period of ['7d', '30d', '90d']) {
        const data = analyticsFixture(period);
        assert.equal(data.period, period);
        assert.equal(data.daily.length, Number.parseInt(period, 10));
        assert.equal(data.heatmap.length, 168);
        assert.ok(data.top_courses.length <= 10 && data.top_lectures.length <= 10);
    }
});
