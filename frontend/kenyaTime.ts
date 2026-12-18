const kenyaTimeZone = 'Africa/Nairobi';

export interface KenyaTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
}

export function getKenyaTimeParts(date: Date = new Date()): KenyaTimeParts {
  const parts = new Intl.DateTimeFormat('en-KE', {
    timeZone: kenyaTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const value = (type: 'year' | 'month' | 'day' | 'hour') => {
    const part = parts.find((item) => item.type === type);
    if (!part) throw new Error(`Unable to determine Kenya ${type}.`);
    const numericValue = Number(part.value);
    if (!Number.isInteger(numericValue)) throw new Error(`Invalid Kenya ${type}: ${part.value}.`);
    return numericValue;
  };

  return {
    year: value('year'),
    month: value('month'),
    day: value('day'),
    hour: value('hour'),
  };
}

export function getKenyaCalendarDate(date: Date = new Date()): Date {
  const { year, month, day } = getKenyaTimeParts(date);
  return new Date(year, month - 1, day);
}

export function getKenyaDateKey(date: Date = new Date()): string {
  const { year, month, day } = getKenyaTimeParts(date);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getKenyaGreeting(date: Date = new Date()): string {
  const { hour } = getKenyaTimeParts(date);
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatKenyaDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: kenyaTimeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatKenyaTime(date: Date = new Date()): string {
  const time = new Intl.DateTimeFormat('en-KE', {
    timeZone: kenyaTimeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  return `${time} EAT`;
}
