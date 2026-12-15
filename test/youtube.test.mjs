import { test } from 'node:test';
import assert from 'node:assert/strict';
import { youtubeVideoId } from '../src/utils/youtube.js';

const ID = 'dQw4w9WgXcQ';

test('reads the id from watch links, whatever else is in the query', () => {
    for (const link of [
        `https://www.youtube.com/watch?v=${ID}`,
        `https://www.youtube.com/watch?v=${ID}&t=30`,
        `https://www.youtube.com/watch?v=${ID}&t=1m5s&list=PL123`,
        `https://www.youtube.com/watch?feature=share&v=${ID}`,
        `https://youtube.com/watch?v=${ID}&si=abcDEF`,
        `https://m.youtube.com/watch?v=${ID}`,
        `https://music.youtube.com/watch?v=${ID}`,
        `http://www.youtube.com/watch?v=${ID}#t=10`,
        `www.youtube.com/watch?v=${ID}`,
    ]) {
        assert.equal(youtubeVideoId(link), ID, link);
    }
});

test('reads the id from short and path-style links', () => {
    for (const link of [
        `https://youtu.be/${ID}`,
        `https://youtu.be/${ID}?t=30`,
        `https://youtu.be/${ID}?si=abcDEF`,
        `youtu.be/${ID}`,
        `https://www.youtube.com/embed/${ID}`,
        `https://www.youtube.com/embed/${ID}?start=30`,
        `https://www.youtube-nocookie.com/embed/${ID}`,
        `https://www.youtube.com/shorts/${ID}`,
        `https://www.youtube.com/live/${ID}?feature=shared`,
        `https://www.youtube.com/v/${ID}`,
    ]) {
        assert.equal(youtubeVideoId(link), ID, link);
    }
});

test('accepts a bare id, trimmed', () => {
    assert.equal(youtubeVideoId(ID), ID);
    assert.equal(youtubeVideoId(`  https://youtu.be/${ID}\n`), ID);
});

test('returns null for anything that is not a YouTube video link', () => {
    for (const link of [
        undefined,
        null,
        42,
        '',
        'not a link',
        'https://www.youtube.com/',
        'https://www.youtube.com/watch',
        'https://www.youtube.com/watch?v=short',
        `https://www.youtube.com/channel/UC${ID}`,
        `https://evil.example/watch?v=${ID}`,
        `https://youtu.be.evil.example/${ID}`,
        `https://vimeo.com/${ID}`,
        'https://example.com/video.mp4',
    ]) {
        assert.equal(youtubeVideoId(link), null, String(link));
    }
});
