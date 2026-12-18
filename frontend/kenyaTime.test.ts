import assert from 'node:assert/strict';
import test from 'node:test';
import { getKenyaDateKey, getKenyaGreeting, getKenyaTimeParts } from './kenyaTime';

test('uses Kenya time for greeting periods', () => {
  assert.equal(getKenyaGreeting(new Date('2026-12-18T05:00:00Z')), 'Good morning');
  assert.equal(getKenyaGreeting(new Date('2026-12-18T09:00:00Z')), 'Good afternoon');
  assert.equal(getKenyaGreeting(new Date('2026-12-18T14:00:00Z')), 'Good evening');
});

test('uses the Kenya calendar date across a UTC day boundary', () => {
  const date = new Date('2026-12-17T21:30:00Z');
  assert.deepEqual(getKenyaTimeParts(date), { year: 2026, month: 12, day: 18, hour: 0 });
  assert.equal(getKenyaDateKey(date), '2026-12-18');
});
