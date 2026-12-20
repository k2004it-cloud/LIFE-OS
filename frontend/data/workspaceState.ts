import { createDefaultIntelligenceSettings, createDefaultPersonalization, createEmptyFinance, createEmptyProfile, createEmptyWorkspaceState } from './emptyState';
import type {
  CalendarEvent,
  ActivityEvent,
  AutomationExecution,
  AutomationKind,
  AutomationRule,
  FinancialData,
  FinancialTransaction,
  Goal,
  GoalMilestone,
  Habit,
  HabitRecord,
  InAppAlarm,
  IntelligenceSettings,
  LifeNotification,
  LifeProfile,
  MonthlyBudget,
  Recurrence,
  SavingsContribution,
  Task,
  TaskAttachment,
  TaskSubtask,
  WorkspaceState,
  DashboardWidgetId,
  DashboardWidgetSize,
  GeneralPreferences,
  NavItem,
  PersonalizationSettings,
  QuickActionId,
  ThemePreferences,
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

function isClockTime(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  return Boolean(match && Number(match[1]) < 24 && Number(match[2]) < 60);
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

const automationKinds: AutomationKind[] = ['deadline-reminders', 'daily-briefing', 'habit-checkin', 'budget-alerts', 'goal-progress', 'monthly-financial-summary'];
const notificationCategories = ['tasks', 'calendar', 'habits', 'finance', 'goals', 'briefing'] as const;

function normalizeIntelligence(value: unknown): IntelligenceSettings {
  const defaults = createDefaultIntelligenceSettings();
  if (value === undefined || value === null) return defaults;
  const source = record(value, 'intelligence');
  const categorySource = source.notificationCategories === undefined ? {} : record(source.notificationCategories, 'intelligence.notificationCategories');
  const rawRules = source.automationRules === undefined ? defaults.automationRules : source.automationRules;
  if (!Array.isArray(rawRules)) throw new Error('Saved LifeOS data is invalid: intelligence.automationRules must be a list.');
  const rules = new Map<AutomationKind, AutomationRule>();
  for (const [index, value] of rawRules.entries()) {
    const rule = record(value, `intelligence.automationRules[${index}]`);
    const id = requiredString(rule, 'id', `intelligence.automationRules[${index}]`);
    if (!automationKinds.includes(id as AutomationKind) || typeof rule.enabled !== 'boolean') {
      throw new Error(`Saved LifeOS data is invalid: intelligence.automationRules[${index}] is unsupported.`);
    }
    rules.set(id as AutomationKind, { id: id as AutomationKind, enabled: rule.enabled });
  }
  const activityEvents = optionalArray(source, 'activityEvents', 'intelligence', (value, index): ActivityEvent => {
    const path = `intelligence.activityEvents[${index}]`;
    const item = record(value, path);
    if (item.entityType !== 'task' || (item.action !== 'completed' && item.action !== 'reopened' && item.action !== 'rescheduled')) throw new Error(`Saved LifeOS data is invalid: ${path} has an unsupported action.`);
    const occurredAt = requiredString(item, 'occurredAt', path);
    if (!Number.isFinite(Date.parse(occurredAt))) throw new Error(`Saved LifeOS data is invalid: ${path}.occurredAt must be a timestamp.`);
    const previousDueAt = optionalString(item, 'previousDueAt', path);
    const newDueAt = optionalString(item, 'newDueAt', path);
    if ((previousDueAt && !Number.isFinite(Date.parse(previousDueAt))) || (newDueAt && !Number.isFinite(Date.parse(newDueAt)))) throw new Error(`Saved LifeOS data is invalid: ${path} has an invalid due date.`);
    return { id: requiredString(item, 'id', path), entityType: 'task', entityId: requiredString(item, 'entityId', path), entityTitle: requiredString(item, 'entityTitle', path), action: item.action, occurredAt, ...(previousDueAt ? { previousDueAt } : {}), ...(newDueAt ? { newDueAt } : {}) };
  });
  const notifications = optionalArray(source, 'notifications', 'intelligence', (value, index): LifeNotification => {
    const path = `intelligence.notifications[${index}]`;
    const item = record(value, path);
    const category = requiredString(item, 'category', path);
    if (!(notificationCategories as readonly string[]).includes(category)) throw new Error(`Saved LifeOS data is invalid: ${path}.category is unsupported.`);
    const createdAt = requiredString(item, 'createdAt', path);
    const readAt = optionalString(item, 'readAt', path);
    if (!Number.isFinite(Date.parse(createdAt)) || (readAt && !Number.isFinite(Date.parse(readAt)))) throw new Error(`Saved LifeOS data is invalid: ${path} has an invalid timestamp.`);
    return { id: requiredString(item, 'id', path), sourceKey: requiredString(item, 'sourceKey', path), category: category as LifeNotification['category'], title: requiredString(item, 'title', path), description: requiredString(item, 'description', path), createdAt, ...(readAt ? { readAt } : {}) };
  });
  const automationHistory = optionalArray(source, 'automationHistory', 'intelligence', (value, index): AutomationExecution => {
    const path = `intelligence.automationHistory[${index}]`;
    const item = record(value, path);
    const ruleId = requiredString(item, 'ruleId', path);
    if (!automationKinds.includes(ruleId as AutomationKind) || (item.result !== 'notification-created' && item.result !== 'skipped')) throw new Error(`Saved LifeOS data is invalid: ${path} is unsupported.`);
    const executedAt = requiredString(item, 'executedAt', path);
    if (!Number.isFinite(Date.parse(executedAt))) throw new Error(`Saved LifeOS data is invalid: ${path}.executedAt must be a timestamp.`);
    return { id: requiredString(item, 'id', path), ruleId: ruleId as AutomationKind, sourceKey: requiredString(item, 'sourceKey', path), executedAt, result: item.result };
  });
  return {
    aiEnabled: source.aiEnabled === undefined ? defaults.aiEnabled : typeof source.aiEnabled === 'boolean' ? source.aiEnabled : (() => { throw new Error('Saved LifeOS data is invalid: intelligence.aiEnabled must be boolean.'); })(),
    browserNotifications: source.browserNotifications === undefined ? defaults.browserNotifications : typeof source.browserNotifications === 'boolean' ? source.browserNotifications : (() => { throw new Error('Saved LifeOS data is invalid: intelligence.browserNotifications must be boolean.'); })(),
    popupNotifications: source.popupNotifications === undefined ? defaults.popupNotifications : typeof source.popupNotifications === 'boolean' ? source.popupNotifications : (() => { throw new Error('Saved LifeOS data is invalid: intelligence.popupNotifications must be boolean.'); })(),
    alarmSound: source.alarmSound === undefined || source.alarmSound === 'classic' ? defaults.alarmSound : source.alarmSound === 'lifeos' || source.alarmSound === 'gentle' || source.alarmSound === 'digital' || source.alarmSound === 'device' || source.alarmSound === 'silent' ? source.alarmSound : (() => { throw new Error('Saved LifeOS data is invalid: intelligence.alarmSound is unsupported.'); })(),
    alarms: optionalArray(source, 'alarms', 'intelligence', (value, index): InAppAlarm => {
      const path = `intelligence.alarms[${index}]`;
      const alarm = record(value, path);
      const time = requiredString(alarm, 'time', path);
      const weekdays = alarm.weekdays;
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !Array.isArray(weekdays) || weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) throw new Error(`Saved LifeOS data is invalid: ${path} has an invalid schedule.`);
      const lastTriggeredDate = optionalString(alarm, 'lastTriggeredDate', path);
      const snoozedUntil = optionalString(alarm, 'snoozedUntil', path);
      if (snoozedUntil && !Number.isFinite(Date.parse(snoozedUntil))) throw new Error(`Saved LifeOS data is invalid: ${path}.snoozedUntil must be a timestamp.`);
      if (typeof alarm.enabled !== 'boolean') throw new Error(`Saved LifeOS data is invalid: ${path}.enabled must be boolean.`);
      return { id: requiredString(alarm, 'id', path), label: requiredString(alarm, 'label', path), time, weekdays: [...new Set(weekdays as number[])], enabled: alarm.enabled, ...(lastTriggeredDate ? { lastTriggeredDate } : {}), ...(snoozedUntil ? { snoozedUntil } : {}) };
    }),
    notificationFrequency: source.notificationFrequency === undefined ? defaults.notificationFrequency : source.notificationFrequency === 'immediate' || source.notificationFrequency === 'daily-digest' ? source.notificationFrequency : (() => { throw new Error('Saved LifeOS data is invalid: intelligence.notificationFrequency is unsupported.'); })(),
    notificationCategories: Object.fromEntries(notificationCategories.map((category) => {
      const enabled = categorySource[category];
      if (enabled !== undefined && typeof enabled !== 'boolean') throw new Error(`Saved LifeOS data is invalid: intelligence.notificationCategories.${category} must be boolean.`);
      return [category, enabled ?? defaults.notificationCategories[category]];
    })) as IntelligenceSettings['notificationCategories'],
    automationRules: defaults.automationRules.map((rule) => rules.get(rule.id) ?? rule),
    activityEvents: activityEvents.slice(-500),
    notifications: notifications.slice(-200),
    automationHistory: automationHistory.slice(-500),
  };
}

const widgetIds: DashboardWidgetId[] = ['intelligence', 'overview', 'progress', 'tasks', 'calendar', 'habits', 'goals', 'finance', 'notifications', 'notes', 'deadlines', 'weekly-performance', 'quick-actions', 'daily-briefing', 'recommendations'];
const widgetSizes: DashboardWidgetSize[] = ['small', 'medium', 'large', 'wide'];
const quickActionIds: QuickActionId[] = ['create-task', 'add-event', 'record-expense', 'create-goal', 'record-habit', 'assistant', 'add-note'];
const navItems: NavItem[] = ['Dashboard', 'Tasks', 'Calendar', 'Habits', 'Finance', 'Goals', 'AI Assistant', 'Reports', 'Settings', 'Help & Support'];

function normalizePersonalization(value: unknown): PersonalizationSettings {
  const defaults = createDefaultPersonalization();
  if (value === undefined || value === null) return defaults;
  const source = record(value, 'personalization');
  const rawLayouts = source.layouts === undefined ? defaults.layouts : source.layouts;
  if (!Array.isArray(rawLayouts) || rawLayouts.length > 30) throw new Error('Saved LifeOS data is invalid: personalization.layouts must be a list of at most 30 layouts.');
  const layouts = rawLayouts.map((value, index) => {
    const path = `personalization.layouts[${index}]`;
    const layout = record(value, path);
    if (!Array.isArray(layout.widgets)) throw new Error(`Saved LifeOS data is invalid: ${path}.widgets must be a list.`);
    const widgets = layout.widgets.map((value, widgetIndex) => {
      const widgetPath = `${path}.widgets[${widgetIndex}]`;
      const widget = record(value, widgetPath);
      const id = requiredString(widget, 'id', widgetPath);
      if (!widgetIds.includes(id as DashboardWidgetId) || typeof widget.visible !== 'boolean' || !widgetSizes.includes(widget.size as DashboardWidgetSize)) throw new Error(`Saved LifeOS data is invalid: ${widgetPath} is unsupported.`);
      return { id: id as DashboardWidgetId, visible: widget.visible, size: widget.size as DashboardWidgetSize };
    });
    if (new Set(widgets.map((widget) => widget.id)).size !== widgets.length) throw new Error(`Saved LifeOS data is invalid: ${path} contains duplicate widgets.`);
    return { id: requiredString(layout, 'id', path), name: requiredString(layout, 'name', path).slice(0, 50), widgets };
  });
  if (!layouts.length || new Set(layouts.map((layout) => layout.id)).size !== layouts.length) throw new Error('Saved LifeOS data is invalid: personalization must have unique dashboard layouts.');

  const themeSource = source.theme === undefined ? {} : record(source.theme, 'personalization.theme');
  const defaultTheme = defaults.theme;
  const mode = themeSource.mode ?? defaultTheme.mode;
  const background = themeSource.background ?? defaultTheme.background;
  const density = themeSource.density ?? defaultTheme.density;
  const textSize = themeSource.textSize ?? defaultTheme.textSize;
  const animations = themeSource.animations ?? defaultTheme.animations;
  const highContrast = themeSource.highContrast ?? defaultTheme.highContrast;
  const accentColor = themeSource.accentColor ?? defaultTheme.accentColor;
  if (!['dark', 'light', 'system'].includes(String(mode)) || !['image', 'gradient', 'plain'].includes(String(background)) || !['comfortable', 'compact'].includes(String(density)) || !['normal', 'large'].includes(String(textSize)) || typeof animations !== 'boolean' || typeof highContrast !== 'boolean' || typeof accentColor !== 'string' || !/^#[0-9a-f]{6}$/i.test(accentColor)) throw new Error('Saved LifeOS data is invalid: personalization.theme contains unsupported settings.');

  const generalSource = source.general === undefined ? {} : record(source.general, 'personalization.general');
  const generalDefaults = defaults.general;
  const landingPage = generalSource.landingPage ?? generalDefaults.landingPage;
  const dateFormat = generalSource.dateFormat ?? generalDefaults.dateFormat;
  const timeFormat = generalSource.timeFormat ?? generalDefaults.timeFormat;
  const navigationStyle = generalSource.navigationStyle ?? generalDefaults.navigationStyle;
  const defaultCalendarView = generalSource.defaultCalendarView ?? generalDefaults.defaultCalendarView;
  const firstDayOfWeek = generalSource.firstDayOfWeek ?? generalDefaults.firstDayOfWeek;
  const defaultEventDuration = generalSource.defaultEventDuration ?? generalDefaults.defaultEventDuration;
  const workingDaysValue = generalSource.workingDays ?? generalDefaults.workingDays;
  const dailyTaskLimit = generalSource.dailyTaskLimit ?? generalDefaults.dailyTaskLimit;
  const reminderIntervalMinutes = generalSource.reminderIntervalMinutes ?? generalDefaults.reminderIntervalMinutes;
  const focusMinutes = generalSource.focusMinutes ?? generalDefaults.focusMinutes;
  const breakMinutes = generalSource.breakMinutes ?? generalDefaults.breakMinutes;
  const priorityManagement = generalSource.priorityManagement ?? generalDefaults.priorityManagement;
  const weeklyPlanningDay = generalSource.weeklyPlanningDay ?? generalDefaults.weeklyPlanningDay;
  if (!navItems.includes(landingPage as NavItem) || !['en-KE', 'en-US', 'iso'].includes(String(dateFormat)) || !['12h', '24h'].includes(String(timeFormat)) || !['expanded', 'compact'].includes(String(navigationStyle)) || !['month', 'week', 'day'].includes(String(defaultCalendarView)) || typeof firstDayOfWeek !== 'number' || !Number.isInteger(firstDayOfWeek) || firstDayOfWeek < 0 || firstDayOfWeek > 6 || typeof defaultEventDuration !== 'number' || defaultEventDuration < 15 || defaultEventDuration > 240 || !Array.isArray(workingDaysValue) || workingDaysValue.some((day) => typeof day !== 'number' || !Number.isInteger(day) || day < 0 || day > 6) || typeof dailyTaskLimit !== 'number' || dailyTaskLimit < 1 || dailyTaskLimit > 50 || typeof reminderIntervalMinutes !== 'number' || ![5, 10, 15, 30, 60].includes(reminderIntervalMinutes) || typeof focusMinutes !== 'number' || focusMinutes < 10 || focusMinutes > 120 || typeof breakMinutes !== 'number' || breakMinutes < 1 || breakMinutes > 60 || !['manual', 'deadline-first', 'priority-first'].includes(String(priorityManagement)) || typeof weeklyPlanningDay !== 'number' || !Number.isInteger(weeklyPlanningDay) || weeklyPlanningDay < 0 || weeklyPlanningDay > 6) throw new Error('Saved LifeOS data is invalid: personalization.general contains unsupported settings.');
  const general: GeneralPreferences = {
    language: 'en',
    timeZone: optionalString(generalSource, 'timeZone', 'personalization.general') ?? generalDefaults.timeZone,
    dateFormat: dateFormat as GeneralPreferences['dateFormat'],
    timeFormat: timeFormat as GeneralPreferences['timeFormat'],
    firstDayOfWeek,
    landingPage: landingPage as NavItem,
    navigationStyle: navigationStyle as GeneralPreferences['navigationStyle'],
    defaultCalendarView: defaultCalendarView as GeneralPreferences['defaultCalendarView'],
    defaultEventDuration,
    workingDays: [...new Set(workingDaysValue as number[])],
    workingStart: optionalString(generalSource, 'workingStart', 'personalization.general') ?? generalDefaults.workingStart,
    workingEnd: optionalString(generalSource, 'workingEnd', 'personalization.general') ?? generalDefaults.workingEnd,
    dailyTaskLimit, reminderIntervalMinutes, focusMinutes, breakMinutes,
    priorityManagement: priorityManagement as GeneralPreferences['priorityManagement'], weeklyPlanningDay,
  };
  try { new Intl.DateTimeFormat('en', { timeZone: general.timeZone }).format(new Date()); }
  catch { throw new Error('Saved LifeOS data is invalid: personalization.general.timeZone must be a valid time zone.'); }
  if (!isClockTime(general.workingStart) || !isClockTime(general.workingEnd)) throw new Error('Saved LifeOS data is invalid: personalization.general working hours must use HH:mm.');

  const rawModes = source.modes === undefined ? defaults.modes : source.modes;
  if (!Array.isArray(rawModes) || rawModes.length > 20) throw new Error('Saved LifeOS data is invalid: personalization.modes must be a list.');
  const modes = rawModes.map((value, index) => {
    const path = `personalization.modes[${index}]`;
    const item = record(value, path);
    const layoutId = requiredString(item, 'layoutId', path);
    if (!layouts.some((layout) => layout.id === layoutId)) throw new Error(`Saved LifeOS data is invalid: ${path} references a missing dashboard layout.`);
    const rawModules = optionalStringArray(item, 'visibleModules', path).filter((module): module is NavItem => navItems.includes(module as NavItem));
    const rawActions = optionalStringArray(item, 'quickActions', path).filter((action): action is QuickActionId => quickActionIds.includes(action as QuickActionId));
    return { id: requiredString(item, 'id', path), name: requiredString(item, 'name', path).slice(0, 50), layoutId, visibleModules: [...new Set(['Dashboard' as NavItem, ...rawModules])], quickActions: [...new Set(rawActions)] };
  });
  if (!modes.length || new Set(modes.map((item) => item.id)).size !== modes.length) throw new Error('Saved LifeOS data is invalid: personalization must have unique life modes.');
  const requestedMode = optionalString(source, 'activeModeId', 'personalization') ?? defaults.activeModeId;
  const activeModeId = modes.some((item) => item.id === requestedMode) ? requestedMode : modes[0].id;
  const requestedLayout = optionalString(source, 'activeLayoutId', 'personalization') ?? defaults.activeLayoutId;
  const activeLayoutId = layouts.some((item) => item.id === requestedLayout) ? requestedLayout : modes.find((item) => item.id === activeModeId)!.layoutId;

  const workflows = optionalArray(source, 'workflows', 'personalization', (value, index) => {
    const path = `personalization.workflows[${index}]`;
    const item = record(value, path);
    const schedule = item.schedule ?? 'manual';
    const scheduledDay = item.scheduledDay ?? 1;
    const enabled = item.enabled ?? false;
    if (!['manual', 'daily', 'weekly'].includes(String(schedule)) || typeof scheduledDay !== 'number' || !Number.isInteger(scheduledDay) || scheduledDay < 0 || scheduledDay > 6 || typeof enabled !== 'boolean') throw new Error(`Saved LifeOS data is invalid: ${path} has unsupported scheduling settings.`);
    const steps = optionalArray(item, 'steps', path, (stepValue, stepIndex) => {
      const stepPath = `${path}.steps[${stepIndex}]`;
      const step = record(stepValue, stepPath);
      const destination = requiredString(step, 'destination', stepPath);
      if (!navItems.includes(destination as NavItem)) throw new Error(`Saved LifeOS data is invalid: ${stepPath}.destination is unsupported.`);
      return { id: requiredString(step, 'id', stepPath), title: requiredString(step, 'title', stepPath).slice(0, 100), destination: destination as NavItem };
    });
    if (!steps.length || steps.length > 20) throw new Error(`Saved LifeOS data is invalid: ${path} must have between 1 and 20 workflow steps.`);
    const completedDates = optionalStringArray(item, 'completedDates', path);
    if (completedDates.some((date) => !/^\d{4}-\d{2}-\d{2}$/.test(date))) throw new Error(`Saved LifeOS data is invalid: ${path}.completedDates must contain dates.`);
    const completedStepIds = optionalStringArray(item, 'completedStepIds', path).filter((id) => steps.some((step) => step.id === id));
    const progressDate = optionalString(item, 'progressDate', path);
    if (progressDate && !/^\d{4}-\d{2}-\d{2}$/.test(progressDate)) throw new Error(`Saved LifeOS data is invalid: ${path}.progressDate must be a date.`);
    return { id: requiredString(item, 'id', path), name: requiredString(item, 'name', path).slice(0, 60), description: optionalString(item, 'description', path) ?? '', schedule: schedule as 'manual' | 'daily' | 'weekly', scheduledTime: optionalString(item, 'scheduledTime', path) ?? '08:00', scheduledDay, enabled, steps, completedDates, completedStepIds, ...(progressDate ? { progressDate } : {}), ...(optionalString(item, 'lastPromptedDate', path) ? { lastPromptedDate: optionalString(item, 'lastPromptedDate', path) } : {}) };
  });
  if (workflows.some((workflow) => !isClockTime(workflow.scheduledTime))) throw new Error('Saved LifeOS data is invalid: personalization workflow times must use HH:mm.');
  const notes = optionalArray(source, 'notes', 'personalization', (value, index) => {
    const path = `personalization.notes[${index}]`;
    const note = record(value, path);
    const updatedAt = requiredString(note, 'updatedAt', path);
    if (!Number.isFinite(Date.parse(updatedAt))) throw new Error(`Saved LifeOS data is invalid: ${path}.updatedAt is invalid.`);
    return { id: requiredString(note, 'id', path), text: requiredString(note, 'text', path).slice(0, 2000), updatedAt };
  }).slice(-100);
  const counts = source.interactionCounts === undefined ? {} : record(source.interactionCounts, 'personalization.interactionCounts');
  const interactionCounts: PersonalizationSettings['interactionCounts'] = {};
  for (const nav of navItems) {
    const count = counts[nav];
    if (count !== undefined) {
      if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) throw new Error(`Saved LifeOS data is invalid: personalization.interactionCounts.${nav} must be a non-negative number.`);
      interactionCounts[nav] = Math.min(10_000, Math.floor(count));
    }
  }
  return {
    activeLayoutId, layouts, theme: { mode: mode as ThemePreferences['mode'], accentColor, background: background as ThemePreferences['background'], density: density as ThemePreferences['density'], textSize: textSize as ThemePreferences['textSize'], animations, highContrast },
    general, modes, activeModeId, workflows, notes, interactionCounts,
    dismissedSuggestions: optionalStringArray(source, 'dismissedSuggestions', 'personalization').slice(-100),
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
    intelligence: normalizeIntelligence(source.intelligence),
    personalization: normalizePersonalization(source.personalization),
  };
}
