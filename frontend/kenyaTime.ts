const defaultTimeZone = 'Africa/Nairobi';
let workspaceTimeZone = defaultTimeZone;
let workspaceDateFormat: 'en-KE' | 'en-US' | 'iso' = 'en-KE';
let workspaceTimeFormat: '12h' | '24h' = '24h';

export function setWorkspaceTimePreferences(preferences: { timeZone: string; dateFormat: 'en-KE' | 'en-US' | 'iso'; timeFormat: '12h' | '24h' }) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: preferences.timeZone }).format(new Date());
    workspaceTimeZone = preferences.timeZone;
  } catch {
    workspaceTimeZone = defaultTimeZone;
  }
  workspaceDateFormat = preferences.dateFormat;
  workspaceTimeFormat = preferences.timeFormat;
}

export function getKenyaClockKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: workspaceTimeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);
}

export interface KenyaTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
}

export function getKenyaTimeParts(date: Date = new Date(), timeZone = workspaceTimeZone): KenyaTimeParts {
  const parts = new Intl.DateTimeFormat('en-KE', {
    timeZone,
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

export function getKenyaDateKey(date: Date = new Date(), timeZone = workspaceTimeZone): string {
  const { year, month, day } = getKenyaTimeParts(date, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getKenyaGreeting(date: Date = new Date()): string {
  const { hour } = getKenyaTimeParts(date);
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatKenyaDate(date: Date = new Date()): string {
  if (workspaceDateFormat === 'iso') {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: workspaceTimeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  }
  return new Intl.DateTimeFormat(workspaceDateFormat === 'en-US' ? 'en-US' : 'en-KE', {
    timeZone: workspaceTimeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatKenyaTime(date: Date = new Date()): string {
  const time = new Intl.DateTimeFormat(workspaceDateFormat === 'en-US' ? 'en-US' : 'en-KE', {
    timeZone: workspaceTimeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: workspaceTimeFormat === '12h' ? 'h12' : 'h23',
  }).format(date);
  const zone = workspaceTimeZone === 'Africa/Nairobi'
    ? 'EAT'
    : new Intl.DateTimeFormat('en', { timeZone: workspaceTimeZone, timeZoneName: 'short' }).formatToParts(date).find((part) => part.type === 'timeZoneName')?.value ?? workspaceTimeZone;
  return `${time} ${zone}`;
}
