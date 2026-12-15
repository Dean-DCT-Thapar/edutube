// The change-password page said "at least 6 characters" but refused exactly 6 (it checked > 6).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_PASSWORD_LENGTH, isLongEnoughPassword } from '../src/utils/passwordRules.js';

test('6 characters is long enough; 5 is not', () => {
    assert.equal(MIN_PASSWORD_LENGTH, 6);
    assert.equal(isLongEnoughPassword('abc123'), true);
    assert.equal(isLongEnoughPassword('abc1234'), true);
    assert.equal(isLongEnoughPassword('abc12'), false);
    assert.equal(isLongEnoughPassword(''), false);
    assert.equal(isLongEnoughPassword(undefined), false);
});
