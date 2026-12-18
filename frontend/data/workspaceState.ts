import { createEmptyFinance, createEmptyProfile, createEmptyWorkspaceState } from './emptyState';
import type {
  CalendarEvent,
  FinancialData,
  FinancialTransaction,
  Goal,
  GoalMilestone,
  Habit,
  HabitRecord,
  LifeProfile,
  MonthlyBudget,
  Recurrence,
  SavingsContribution,
  Task,
  TaskAttachment,
  TaskSubtask,
  WorkspaceState,
} from '../types';

type DataRecord = Record<string, unknown>;

function record(value: unknown, path: string): DataRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`Saved LifeOS data is invalid: ${path} must be an object.`);
  }
  return value as DataRecord;
}

function requiredString(source: DataRecord, key: string, path: string): string {
  const value = source[key];
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.${key} must be a non-empty string.`);
  }
  return value;
}

function optionalString(source: DataRecord, key: string, path: string): string | undefined {
  const value = source[key];
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') {
    throw new Error(`Saved LifeOS data is invalid: ${path}.${key} must be text.`);
  }
  return value;
}

function optionalNumber(source: DataRecord, key: string, path: string): number | undefined {
  const value = source[key];
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.${key} must be a finite number.`);
  }
  return value;
}

function optionalStringArray(source: DataRecord, key: string, path: string): string[] {
  const value = source[key];
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.${key} must be a list of text values.`);
  }
  return value;
}

function optionalArray<T>(source: DataRecord, key: string, path: string, normalize: (value: unknown, index: number) => T): T[] {
  const value = source[key];
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.${key} must be a list.`);
  }
  return value.map(normalize);
}

function normalizeRecurrence(value: unknown, path: string): Recurrence {
  if (value === undefined || value === null) return 'none';
  if (value === 'none' || value === 'daily' || value === 'weekly' || value === 'monthly') return value;
  throw new Error(`Saved LifeOS data is invalid: ${path} has an unsupported recurrence.`);
}

function normalizeSubtask(value: unknown, index: number): TaskSubtask {
  const path = `tasks.subtasks[${index}]`;
  const source = record(value, path);
  if (typeof source.completed !== 'boolean') {
    throw new Error(`Saved LifeOS data is invalid: ${path}.completed must be boolean.`);
  }
  return {
    id: requiredString(source, 'id', path),
    title: requiredString(source, 'title', path),
    completed: source.completed,
  };
}

function normalizeAttachment(value: unknown, index: number): TaskAttachment {
  const path = `tasks.attachments[${index}]`;
  const source = record(value, path);
  const size = optionalNumber(source, 'size', path);
  if (size === undefined || size < 0) throw new Error(`Saved LifeOS data is invalid: ${path}.size must be non-negative.`);
  return {
    id: requiredString(source, 'id', path),
    name: requiredString(source, 'name', path),
    path: requiredString(source, 'path', path),
    size,
    contentType: requiredString(source, 'contentType', path),
    uploadedAt: requiredString(source, 'uploadedAt', path),
  };
}

function normalizeTask(value: unknown, index: number): Task {
  const path = `tasks[${index}]`;
  const source = record(value, path);
  if (typeof source.completed !== 'boolean') {
    throw new Error(`Saved LifeOS data is invalid: ${path}.completed must be boolean.`);
  }
  const priority = optionalString(source, 'priority', path);
  if (priority && !['Urgent', 'High', 'Medium', 'Normal', 'Low'].includes(priority)) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.priority is unsupported.`);
  }
  const estimatedMinutes = optionalNumber(source, 'estimatedMinutes', path);
  if (estimatedMinutes !== undefined && estimatedMinutes < 0) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.estimatedMinutes cannot be negative.`);
  }
  const recurrenceUntil = optionalString(source, 'recurrenceUntil', path);
  const completedOccurrences = optionalStringArray(source, 'completedOccurrences', path);
  if ((recurrenceUntil && !/^\d{4}-\d{2}-\d{2}$/.test(recurrenceUntil))
    || completedOccurrences.some((date) => !/^\d{4}-\d{2}-\d{2}$/.test(date))) {
    throw new Error(`Saved LifeOS data is invalid: ${path} has an invalid recurrence date.`);
  }
  return {
    ...source,
    id: requiredString(source, 'id', path),
    title: requiredString(source, 'title', path),
    completed: source.completed,
    ...(priority ? { priority: priority as Task['priority'] } : {}),
    ...(optionalString(source, 'dueTime', path) ? { dueTime: optionalString(source, 'dueTime', path) } : {}),
    ...(optionalString(source, 'dueAt', path) ? { dueAt: optionalString(source, 'dueAt', path) } : {}),
    ...(optionalString(source, 'description', path) ? { description: optionalString(source, 'description', path) } : {}),
    ...(optionalString(source, 'category', path) ? { category: optionalString(source, 'category', path) } : {}),
    ...(optionalString(source, 'notes', path) ? { notes: optionalString(source, 'notes', path) } : {}),
    ...(estimatedMinutes !== undefined ? { estimatedMinutes } : {}),
    recurrence: normalizeRecurrence(source.recurrence, `${path}.recurrence`),
    completedOccurrences,
    ...(recurrenceUntil ? { recurrenceUntil } : {}),
    tags: optionalStringArray(source, 'tags', path),
    dependsOn: optionalStringArray(source, 'dependsOn', path),
    subtasks: optionalArray(source, 'subtasks', path, normalizeSubtask),
    attachments: optionalArray(source, 'attachments', path, normalizeAttachment),
  };
}

function normalizeEvent(value: unknown, index: number): CalendarEvent {
  const path = `events[${index}]`;
  const source = record(value, path);
  const color = requiredString(source, 'color', path);
  if (!['blue', 'green', 'purple', 'orange'].includes(color)) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.color is unsupported.`);
  }
  const reminderMinutesBefore = optionalNumber(source, 'reminderMinutesBefore', path);
  if (reminderMinutesBefore !== undefined && reminderMinutesBefore < 0) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.reminderMinutesBefore cannot be negative.`);
  }
  const recurrenceUntil = optionalString(source, 'recurrenceUntil', path);
  if (recurrenceUntil && !/^\d{4}-\d{2}-\d{2}$/.test(recurrenceUntil)) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.recurrenceUntil must be a date.`);
  }
  return {
    ...source,
    id: requiredString(source, 'id', path),
    title: requiredString(source, 'title', path),
    startTime: requiredString(source, 'startTime', path),
    endTime: requiredString(source, 'endTime', path),
    color: color as CalendarEvent['color'],
    recurrence: normalizeRecurrence(source.recurrence, `${path}.recurrence`),
    ...(reminderMinutesBefore !== undefined ? { reminderMinutesBefore } : {}),
    ...(recurrenceUntil ? { recurrenceUntil } : {}),
  };
}

function normalizeHabitRecord(value: unknown, index: number): HabitRecord {
  const path = `habits.records[${index}]`;
  const source = record(value, path);
  const date = requiredString(source, 'date', path);
  const valueNumber = optionalNumber(source, 'value', path);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || valueNumber === undefined || typeof source.completed !== 'boolean') {
    throw new Error(`Saved LifeOS data is invalid: ${path} has an invalid date, value, or completion flag.`);
  }
  return { date, value: valueNumber, completed: source.completed, ...(optionalString(source, 'note', path) ? { note: optionalString(source, 'note', path) } : {}) };
}

function normalizeHabit(value: unknown, index: number): Habit {
  const path = `habits[${index}]`;
  const source = record(value, path);
  const percentage = optionalNumber(source, 'percentage', path);
  const streakDays = optionalNumber(source, 'streakDays', path);
  if (percentage === undefined || percentage < 0 || percentage > 100 || streakDays === undefined || streakDays < 0 || typeof source.completedToday !== 'boolean') {
    throw new Error(`Saved LifeOS data is invalid: ${path} has invalid progress values.`);
  }
  const frequency = optionalString(source, 'frequency', path);
  if (frequency && !['daily', 'weekdays', 'selected-days', 'weekly'].includes(frequency)) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.frequency is unsupported.`);
  }
  const trackingMethod = optionalString(source, 'trackingMethod', path);
  if (trackingMethod && !['yes-no', 'numeric', 'duration', 'repetitions'].includes(trackingMethod)) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.trackingMethod is unsupported.`);
  }
  const weekdays = source.weekdays === undefined ? [] : source.weekdays;
  if (!Array.isArray(weekdays) || weekdays.some((day) => typeof day !== 'number' || !Number.isInteger(day) || day < 0 || day > 6)) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.weekdays must contain days from 0 to 6.`);
  }
  return {
    ...source,
    id: requiredString(source, 'id', path),
    name: requiredString(source, 'name', path),
    percentage,
    streakDays,
    completedToday: source.completedToday,
    color: optionalString(source, 'color', path) ?? '#35c9ba',
    frequency: (frequency as Habit['frequency']) ?? 'daily',
    trackingMethod: (trackingMethod as Habit['trackingMethod']) ?? 'yes-no',
    weekdays,
    records: optionalArray(source, 'records', path, normalizeHabitRecord),
  };
}

function normalizeMilestone(value: unknown, index: number): GoalMilestone {
  const path = `goals.milestones[${index}]`;
  const source = record(value, path);
  if (typeof source.completed !== 'boolean') throw new Error(`Saved LifeOS data is invalid: ${path}.completed must be boolean.`);
  return {
    ...source,
    id: requiredString(source, 'id', path),
    title: requiredString(source, 'title', path),
    completed: source.completed,
    linkedTaskIds: optionalStringArray(source, 'linkedTaskIds', path),
  };
}

function normalizeGoal(value: unknown, index: number): Goal {
  const path = `goals[${index}]`;
  const source = record(value, path);
  const percentage = optionalNumber(source, 'percentage', path);
  if (percentage === undefined || percentage < 0 || percentage > 100) {
    throw new Error(`Saved LifeOS data is invalid: ${path}.percentage must be between 0 and 100.`);
  }
  if (source.type !== 'degree' && source.type !== 'savings') {
    throw new Error(`Saved LifeOS data is invalid: ${path}.type is unsupported.`);
  }
  return {
    ...source,
    id: requiredString(source, 'id', path),
    title: requiredString(source, 'title', path),
    percentage,
    type: source.type,
    milestones: optionalArray(source, 'milestones', path, normalizeMilestone),
  };
}

function normalizeTransaction(value: unknown, index: number): FinancialTransaction {
  const path = `finance.transactions[${index}]`;
  const source = record(value, path);
  const amount = optionalNumber(source, 'amount', path);
  if (amount === undefined || amount <= 0 || (source.type !== 'income' && source.type !== 'expense')) {
    throw new Error(`Saved LifeOS data is invalid: ${path} has an invalid amount or type.`);
  }
  return {
    ...source,
    id: requiredString(source, 'id', path),
    type: source.type,
    amount,
    currency: requiredString(source, 'currency', path),
    description: requiredString(source, 'description', path),
    category: requiredString(source, 'category', path),
    date: requiredString(source, 'date', path),
    createdAt: requiredString(source, 'createdAt', path),
  };
}

function normalizeBudget(value: unknown, index: number): MonthlyBudget {
  const path = `finance.budgets[${index}]`;
  const source = record(value, path);
  const amount = optionalNumber(source, 'amount', path);
  if (!/^\d{4}-\d{2}$/.test(requiredString(source, 'month', path)) || amount === undefined || amount <= 0) {
    throw new Error(`Saved LifeOS data is invalid: ${path} has an invalid month or amount.`);
  }
  return {
    ...source,
    id: requiredString(source, 'id', path),
    month: requiredString(source, 'month', path),
    category: requiredString(source, 'category', path),
    amount,
  };
}

function normalizeContribution(value: unknown, index: number): SavingsContribution {
  const path = `finance.contributions[${index}]`;
  const source = record(value, path);
  const amount = optionalNumber(source, 'amount', path);
  if (amount === undefined || amount <= 0) throw new Error(`Saved LifeOS data is invalid: ${path}.amount must be positive.`);
  return {
    ...source,
    id: requiredString(source, 'id', path),
    goalId: requiredString(source, 'goalId', path),
    amount,
    date: requiredString(source, 'date', path),
  };
}

function normalizeFinance(value: unknown): FinancialData {
  if (value === undefined || value === null) return createEmptyFinance();
  const source = record(value, 'finance');
  const base = createEmptyFinance();
  const readMoney = (key: keyof Pick<FinancialData, 'currentSavings' | 'monthGrowth' | 'income' | 'expenses' | 'savings'>) => {
    const raw = source[key];
    if (raw === undefined || raw === null) return base[key];
    if (typeof raw !== 'string' && typeof raw !== 'number') {
      throw new Error(`Saved LifeOS data is invalid: finance.${key} must be text or a number.`);
    }
    return String(raw);
  };
  const chartPoints = source.chartPoints === undefined ? [] : source.chartPoints;
  if (!Array.isArray(chartPoints)) throw new Error('Saved LifeOS data is invalid: finance.chartPoints must be a list.');
  const normalizedChartPoints = chartPoints.map((entry, index) => {
    const point = record(entry, `finance.chartPoints[${index}]`);
    const amount = optionalNumber(point, 'amount', `finance.chartPoints[${index}]`);
    if (amount === undefined) throw new Error(`Saved LifeOS data is invalid: finance.chartPoints[${index}].amount must be finite.`);
    return { label: requiredString(point, 'label', `finance.chartPoints[${index}]`), amount };
  });
  const transactions = optionalArray(source, 'transactions', 'finance', normalizeTransaction);
  const budgets = optionalArray(source, 'budgets', 'finance', normalizeBudget);
  const contributions = optionalArray(source, 'contributions', 'finance', normalizeContribution);
  const legacySummary = source.legacySummary === undefined && source.transactions === undefined
    ? {
        income: readMoney('income'),
        expenses: readMoney('expenses'),
        savings: readMoney('savings'),
        currentSavings: readMoney('currentSavings'),
      }
    : source.legacySummary;

  return {
    ...base,
    ...source,
    currency: optionalString(source, 'currency', 'finance') ?? base.currency,
    currentSavings: readMoney('currentSavings'),
    monthGrowth: readMoney('monthGrowth'),
    income: readMoney('income'),
    expenses: readMoney('expenses'),
    savings: readMoney('savings'),
    chartPoints: normalizedChartPoints,
    transactions,
    budgets,
    contributions,
    ...(legacySummary ? { legacySummary: record(legacySummary, 'finance.legacySummary') as FinancialData['legacySummary'] } : {}),
  };
}

function normalizeProfile(value: unknown, fallback?: LifeProfile): LifeProfile {
  if (value === undefined || value === null) return fallback ?? createEmptyProfile();
  const source = record(value, 'profile');
  const base = fallback ?? createEmptyProfile();
  const supportAreas = optionalStringArray(source, 'supportAreas', 'profile');
  if (source.onboardingComplete !== undefined && typeof source.onboardingComplete !== 'boolean') {
    throw new Error('Saved LifeOS data is invalid: profile.onboardingComplete must be boolean.');
  }
  return {
    ageRange: optionalString(source, 'ageRange', 'profile') ?? base.ageRange,
    role: optionalString(source, 'role', 'profile') ?? base.role,
    primaryGoal: optionalString(source, 'primaryGoal', 'profile') ?? base.primaryGoal,
    biggestChallenge: optionalString(source, 'biggestChallenge', 'profile') ?? base.biggestChallenge,
    dailyRhythm: optionalString(source, 'dailyRhythm', 'profile') ?? base.dailyRhythm,
    supportAreas,
    preferredCheckIn: optionalString(source, 'preferredCheckIn', 'profile') ?? base.preferredCheckIn,
    onboardingComplete: typeof source.onboardingComplete === 'boolean' ? source.onboardingComplete : base.onboardingComplete,
  };
}

export function normalizeWorkspaceState(value: unknown, fallbackProfile?: LifeProfile): WorkspaceState {
  const source = record(value, 'root');
  const defaults = createEmptyWorkspaceState(fallbackProfile ?? createEmptyProfile());
  const tasks = source.tasks === undefined ? [] : source.tasks;
  const events = source.events === undefined ? [] : source.events;
  const habits = source.habits === undefined ? [] : source.habits;
  const goals = source.goals === undefined ? [] : source.goals;
  for (const [key, collection] of [['tasks', tasks], ['events', events], ['habits', habits], ['goals', goals]] as const) {
    if (!Array.isArray(collection)) throw new Error(`Saved LifeOS data is invalid: ${key} must be a list.`);
  }
  return {
    tasks: (tasks as unknown[]).map(normalizeTask),
    events: (events as unknown[]).map(normalizeEvent),
    habits: (habits as unknown[]).map(normalizeHabit),
    goals: (goals as unknown[]).map(normalizeGoal),
    finance: normalizeFinance(source.finance),
    profile: normalizeProfile(source.profile, fallbackProfile ?? defaults.profile),
  };
}
