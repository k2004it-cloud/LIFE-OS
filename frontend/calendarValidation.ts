import { CalendarEvent } from './types';
import { doesRecurrenceOccurOnDate } from './data/moduleMetrics';

export function validateEventTime(startTime: string, endTime: string): string | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)) {
    return 'Use 24-hour times such as 09:30.';
  }
  if (endTime <= startTime) return 'End time must be after start time.';
  return null;
}

export function findOverlappingEvent(
  events: CalendarEvent[],
  date: string,
  startTime: string,
  endTime: string,
  recurrence: CalendarEvent['recurrence'] = 'none',
  recurrenceUntil?: string,
): CalendarEvent | undefined {
  const candidateDate = new Date(`${date}T12:00:00Z`);
  const lastDate = recurrenceUntil ? new Date(`${recurrenceUntil.slice(0, 10)}T12:00:00Z`) : new Date(candidateDate);
  if (!recurrenceUntil && recurrence && recurrence !== 'none') lastDate.setUTCDate(lastDate.getUTCDate() + 400);

  return events.find((event) => {
    if (!(startTime < event.endTime && endTime > event.startTime)) return false;
    if (!event.date) return true;
    if (!recurrence || recurrence === 'none') {
      return doesRecurrenceOccurOnDate(event.date, event.recurrence, date, event.recurrenceUntil);
    }

    for (const occurrence = new Date(candidateDate); occurrence <= lastDate; occurrence.setUTCDate(occurrence.getUTCDate() + 1)) {
      const occurrenceKey = occurrence.toISOString().slice(0, 10);
      if (
        doesRecurrenceOccurOnDate(date, recurrence, occurrenceKey, recurrenceUntil)
        && doesRecurrenceOccurOnDate(event.date, event.recurrence, occurrenceKey, event.recurrenceUntil)
      ) return true;
    }
    return false;
  });
}
