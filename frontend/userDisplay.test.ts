import assert from 'node:assert/strict';
import test from 'node:test';
import { getFirstName, getInitials } from './userDisplay';

test('formats the signed-in user name for greetings and avatar initials', () => {
  assert.equal(getFirstName('  Vitalis   Mukangi '), 'Vitalis');
  assert.equal(getInitials('Vitalis Mukangi'), 'VM');
  assert.equal(getInitials('Amina'), 'AM');
});

test('uses a safe fallback when the profile name is blank', () => {
  assert.equal(getFirstName('  '), 'there');
  assert.equal(getInitials('  '), 'U');
});
