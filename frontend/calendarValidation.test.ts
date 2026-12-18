import assert from 'node:assert/strict';
import test from 'node:test';
import { findOverlappingEvent, validateEventTime } from './calendarValidation';
import { CalendarEvent } from './types';

test('rejects invalid and backwards event times', () => {
  assert.equal(validateEventTime('25:00', '26:00'), 'Use 24-hour times such as 09:30.');
  assert.equal(validateEventTime('11:00', '10:00'), 'End time must be after start time.');
  assert.equal(validateEventTime('09:30', '10:30'), null);
});

test('detects overlaps only on the same date', () => {
  const events: CalendarEvent[] = [
    { id: '1', title: 'Lecture', startTime: '09:00', endTime: '10:30', color: 'blue', date: '2026-12-18' },
  ];
  assert.equal(findOverlappingEvent(events, '2026-12-18', '10:00', '11:00')?.title, 'Lecture');
  assert.equal(findOverlappingEvent(events, '2026-12-19', '10:00', '11:00'), undefined);
});

test('detects overlaps between future recurring occurrences', () => {
  const events: CalendarEvent[] = [
    { id: 'weekly', title: 'Weekly meeting', startTime: '09:00', endTime: '10:00', color: 'blue', date: '2026-12-02', recurrence: 'weekly' },
  ];
  assert.equal(findOverlappingEvent(events, '2026-12-01', '09:30', '10:30', 'daily', '2026-12-20')?.id, 'weekly');
  assert.equal(findOverlappingEvent(events, '2026-12-01', '10:00', '11:00', 'daily', '2026-12-20'), undefined);
});
