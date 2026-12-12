import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LETTER_LOOKS, initialsOf, letterLook } from '../src/app/component/avatarLetters.js';

test('initials for letter avatars', () => {
    assert.equal(initialsOf('Asha Verma'), 'AV');
    assert.equal(initialsOf('  riya  '), 'R');
    assert.equal(initialsOf('Ravi Kumar Singh'), 'RS');
    assert.equal(initialsOf(''), '?');
    assert.equal(initialsOf(null), '?');
});

test('a person keeps the same letter look', () => {
    assert.equal(letterLook(42), letterLook('42'));
    assert.ok(LETTER_LOOKS.includes(letterLook('anyone')));
    assert.ok(LETTER_LOOKS.includes(letterLook(undefined)));
    const seen = new Set(Array.from({ length: 64 }, (_, i) => letterLook(i)));
    assert.ok(seen.size > 4, 'ids spread over the palette');
});
