import { CalendarEvent } from './types';

export function validateEventTime(startTime: string, endTime: string): string | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)) {
    return 'Use 24-hour times such as 09:30.';
  }
  if (endTime <= startTime) return 'End time must be after start time.';
  return null;
}

export function findOverlappingEvent(events: CalendarEvent[], date: string, startTime: string, endTime: string): CalendarEvent | undefined {
  return events.find((event) =>
    (!event.date || event.date === date) &&
    startTime < event.endTime &&
    endTime > event.startTime
  );
}
