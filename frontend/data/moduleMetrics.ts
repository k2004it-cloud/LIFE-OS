import { formatKenyaTime, getKenyaDateKey } from '../kenyaTime';
import type { CalendarEvent, FinancialData, Goal, Habit, Recurrence, SavingsContribution, Task } from '../types';

export interface TaskSummary {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  dueToday: number;
  upcoming: number;
  completionPercentage: number | null;
}

export interface HabitAnalytics {
  currentStreak: number;
  longestStreak: number;
  weeklyConsistency: number | null;
  monthlyConsistency: number | null;
  completedToday: boolean;
}

export interface FinanceSummary {
  income: number;
  expenses: number;
  savings: number;
  currentBalance: number;
  usesLegacySummary: boolean;
  monthlyIncome: number;
  monthlyExpenses: number;
  categoryExpenses: Array<{ category: string; amount: number }>;
  chartPoints: Array<{ label: string; amount: number }>;
}

function getTaskDueDate(task: Task): Date | null {
  if (!task.dueAt) return null;
  const date = new Date(task.dueAt);
  return Number.isFinite(date.getTime()) ? date : null;
}

export function isTaskDueOnDate(task: Task, dateKey: string): boolean {
  const dueDate = getTaskDueDate(task);
  return dueDate !== null && doesRecurrenceOccurOnDate(
    getKenyaDateKey(dueDate),
    task.recurrence,
    dateKey,
    task.recurrenceUntil,
  );
}

export function getTaskDueAtOnDate(task: Task, dateKey: string): Date | null {
  const anchorDate = getTaskDueDate(task);
  if (!anchorDate || !isTaskDueOnDate(task, dateKey)) return null;
  if (!task.recurrence || task.recurrence === 'none') return anchorDate;
  const anchorTime = formatKenyaTime(anchorDate).slice(0, 5);
  const occurrence = new Date(`${dateKey}T${anchorTime}:00+03:00`);
  return Number.isFinite(occurrence.getTime()) ? occurrence : null;
}

export function isTaskCompletedOnDate(task: Task, dateKey: string): boolean {
  if (task.completed) return true;
  if (!task.recurrence || task.recurrence === 'none') return false;
  return task.completedOccurrences?.includes(dateKey) ?? false;
}

export function getTaskSummary(tasks: Task[], now: Date): TaskSummary {
  const todayKey = getKenyaDateKey(now);
  const incomplete = tasks.filter((task) => !isTaskCompletedOnDate(task, todayKey));
  const overdue = incomplete.filter((task) => {
    const dueDate = getTaskDueDate(task);
    if (!dueDate) return false;
    if (task.recurrence && task.recurrence !== 'none') {
      const occurrence = getTaskDueAtOnDate(task, todayKey);
      return occurrence !== null && occurrence.getTime() < now.getTime();
    }
    return getKenyaDateKey(dueDate) < todayKey;
  }).length;
  const dueToday = tasks.filter((task) => isTaskDueOnDate(task, todayKey)).length;
  const upcoming = tasks.filter((task) => {
    if (task.completed) return false;
    const dueDate = getTaskDueDate(task);
    if (!dueDate) return false;
    if (!task.recurrence || task.recurrence === 'none') {
      return !isTaskCompletedOnDate(task, todayKey) && getKenyaDateKey(dueDate) > todayKey;
    }
    return Array.from({ length: 7 }, (_, index) => shiftDateKey(todayKey, index + 1))
      .some((dateKey) => isTaskDueOnDate(task, dateKey));
  }).length;
  const completed = tasks.length - incomplete.length;

  return {
    total: tasks.length,
    completed,
    pending: incomplete.length,
    overdue,
    dueToday,
    upcoming,
    completionPercentage: tasks.length ? Math.round((completed / tasks.length) * 100) : null,
  };
}

function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

function shiftDateKey(dateKey: string, days: number): string {
  const date = parseDateKey(dateKey);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function isHabitScheduledOnDate(habit: Habit, dateKey: string): boolean {
  const date = parseDateKey(dateKey);
  const weekday = date.getUTCDay();
  if (habit.frequency === 'weekdays') return weekday >= 1 && weekday <= 5;
  if (habit.frequency === 'selected-days') return Boolean(habit.weekdays?.includes(weekday));
  if (habit.frequency === 'weekly') {
    const selectedDays = habit.weekdays?.length
      ? habit.weekdays
      : habit.startDate
        ? [parseDateKey(habit.startDate).getUTCDay()]
        : [];
    return selectedDays.includes(weekday);
  }
  return true;
}

export function getHabitAnalytics(habit: Habit, now: Date): HabitAnalytics {
  const todayKey = getKenyaDateKey(now);
  const records = new Map((habit.records ?? []).map((record) => [record.date, record]));
  const hasRecordHistory = records.size > 0;
  const completedToday = records.has(todayKey)
    ? records.get(todayKey)?.completed === true
    : !hasRecordHistory && habit.completedToday;
  const firstRecordDate = [...records.keys()].sort()[0] ?? todayKey;
  const startDate = habit.startDate && habit.startDate < firstRecordDate ? habit.startDate : firstRecordDate;
  const daysSinceStart = Math.max(0, Math.min(3650, Math.floor(
    (parseDateKey(todayKey).getTime() - parseDateKey(startDate).getTime()) / 86_400_000,
  )));

  let longestStreak = 0;
  let run = 0;
  for (let offset = daysSinceStart; offset >= 0; offset -= 1) {
    const dateKey = shiftDateKey(todayKey, -offset);
    if (!isHabitScheduledOnDate(habit, dateKey)) continue;
    if (records.get(dateKey)?.completed) {
      run += 1;
      longestStreak = Math.max(longestStreak, run);
    } else {
      run = 0;
    }
  }

  let currentStreak = 0;
  let cursor = completedToday ? todayKey : shiftDateKey(todayKey, -1);
  for (let offset = 0; offset <= daysSinceStart + 1; offset += 1) {
    if (isHabitScheduledOnDate(habit, cursor)) {
      if (!records.get(cursor)?.completed) break;
      currentStreak += 1;
    }
    cursor = shiftDateKey(cursor, -1);
  }

  const completionRate = (days: number): number | null => {
    let scheduled = 0;
    let completed = 0;
    for (let offset = 0; offset < days; offset += 1) {
      const dateKey = shiftDateKey(todayKey, -offset);
      if (!isHabitScheduledOnDate(habit, dateKey)) continue;
      scheduled += 1;
      if (records.get(dateKey)?.completed) completed += 1;
    }
    return scheduled ? Math.round((completed / scheduled) * 100) : null;
  };

  return {
    currentStreak: hasRecordHistory ? currentStreak : habit.streakDays,
    longestStreak: hasRecordHistory ? longestStreak : habit.streakDays,
    weeklyConsistency: hasRecordHistory ? completionRate(7) : habit.percentage,
    monthlyConsistency: hasRecordHistory ? completionRate(30) : habit.percentage,
    completedToday,
  };
}

export function getGoalProgress(goal: Goal, contributions: SavingsContribution[] = []): number {
  const milestones = goal.milestones ?? [];
  if (goal.type === 'savings' && goal.targetValue && goal.targetValue > 0) {
    const saved = contributions
      .filter((contribution) => contribution.goalId === goal.id)
      .reduce((sum, contribution) => sum + contribution.amount, 0);
    return Math.max(0, Math.min(100, Math.round((saved / goal.targetValue) * 100)));
  }
  if (!milestones.length) return Math.max(0, Math.min(100, goal.percentage));
  const completed = milestones.filter((milestone) => milestone.completed).length;
  return Math.round((completed / milestones.length) * 100);
}

function parseMoney(value: string | undefined): number {
  if (!value) return 0;
  const normalized = value.replace(/,/g, '').replace(/[^\d.-]/g, '');
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : 0;
}

function transactionMonth(date: string): string {
  return date.slice(0, 7);
}

export function getFinanceSummary(finance: FinancialData, monthKey = getKenyaDateKey().slice(0, 7)): FinanceSummary {
  const transactions = finance.transactions ?? [];
  const legacy = finance.legacySummary;
  const income = parseMoney(legacy?.income ?? finance.income)
    + transactions.filter((entry) => entry.type === 'income').reduce((sum, entry) => sum + entry.amount, 0);
  const expenses = parseMoney(legacy?.expenses ?? finance.expenses)
    + transactions.filter((entry) => entry.type === 'expense').reduce((sum, entry) => sum + entry.amount, 0);
  const contributions = (finance.contributions ?? []).reduce((sum, contribution) => sum + contribution.amount, 0);
  const savings = parseMoney(legacy?.savings ?? finance.savings) + contributions;
  const currentBalance = parseMoney(legacy?.currentSavings ?? finance.currentSavings)
    + transactions.reduce((sum, entry) => sum + (entry.type === 'income' ? entry.amount : -entry.amount), 0)
    - contributions;
  const monthTransactions = transactions.filter((entry) => transactionMonth(entry.date) === monthKey);
  const categoryTotals = new Map<string, number>();
  for (const transaction of monthTransactions) {
    if (transaction.type !== 'expense') continue;
    categoryTotals.set(transaction.category, (categoryTotals.get(transaction.category) ?? 0) + transaction.amount);
  }
  const chartMonths = Array.from({ length: 6 }, (_, index) => {
    const date = parseDateKey(`${monthKey}-01`);
    date.setUTCMonth(date.getUTCMonth() - (5 - index));
    const key = date.toISOString().slice(0, 7);
    const monthEntries = transactions.filter((entry) => transactionMonth(entry.date) === key);
    const incomeTotal = monthEntries.filter((entry) => entry.type === 'income').reduce((sum, entry) => sum + entry.amount, 0);
    const expensesTotal = monthEntries.filter((entry) => entry.type === 'expense').reduce((sum, entry) => sum + entry.amount, 0);
    return {
      label: new Intl.DateTimeFormat('en-KE', { month: 'short', timeZone: 'UTC' }).format(date),
      amount: incomeTotal - expensesTotal,
    };
  });

  return {
    income,
    expenses,
    savings,
    currentBalance,
    usesLegacySummary: Boolean(legacy && transactions.length === 0),
    monthlyIncome: monthTransactions.filter((entry) => entry.type === 'income').reduce((sum, entry) => sum + entry.amount, 0),
    monthlyExpenses: monthTransactions.filter((entry) => entry.type === 'expense').reduce((sum, entry) => sum + entry.amount, 0),
    categoryExpenses: [...categoryTotals].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount),
    chartPoints: transactions.length ? chartMonths : finance.chartPoints,
  };
}

function dateKeyInRange(dateKey: string, startDate: string | undefined, endDate: string | undefined): boolean {
  return (!startDate || dateKey >= startDate.slice(0, 10))
    && (!endDate || dateKey <= endDate.slice(0, 10));
}

export function doesRecurrenceOccurOnDate(
  startDate: string,
  recurrence: Recurrence | undefined,
  dateKey: string,
  endDate?: string,
): boolean {
  const anchorKey = startDate.slice(0, 10);
  if (!dateKeyInRange(dateKey, anchorKey, endDate)) return false;
  if (!recurrence || recurrence === 'none') return dateKey === anchorKey;
  const anchor = parseDateKey(anchorKey);
  const candidate = parseDateKey(dateKey);
  if (recurrence === 'daily') return true;
  if (recurrence === 'weekly') return candidate.getUTCDay() === anchor.getUTCDay();
  return candidate.getUTCDate() === anchor.getUTCDate();
}

function addMinutes(date: Date, minutes: number): string {
  return formatKenyaTime(new Date(date.getTime() + minutes * 60_000));
}

export function getCalendarItemsOnDate(
  events: CalendarEvent[],
  tasks: Task[],
  habits: Habit[],
  dateKey: string,
): CalendarEvent[] {
  const eventItems = events
    .filter((event) => !event.source || event.source === 'event')
    .filter((event) => event.date !== undefined && doesRecurrenceOccurOnDate(
      event.date,
      event.recurrence,
      dateKey,
      event.recurrenceUntil,
    ))
    .map((event) => ({ ...event, id: `${event.id}@${dateKey}`, source: 'event' as const, sourceId: event.id, date: dateKey }));

  const taskItems = tasks.flatMap((task) => {
    const anchorDate = getTaskDueDate(task);
    if (!anchorDate || !isTaskDueOnDate(task, dateKey)) return [];
    const anchorTime = formatKenyaTime(anchorDate).slice(0, 5);
    const dueDate = new Date(`${dateKey}T${anchorTime}:00+03:00`);
    const startTime = formatKenyaTime(dueDate);
    return [{
      id: `task:${task.id}:${dateKey}`,
      title: task.title,
      date: dateKey,
      startTime,
      endTime: addMinutes(dueDate, task.estimatedMinutes ?? 30),
      color: 'purple' as const,
      category: 'Task',
      recurrence: 'none' as const,
      source: 'task' as const,
      sourceId: task.id,
      completed: isTaskCompletedOnDate(task, dateKey),
    }];
  });

  const habitItems = habits.flatMap((habit) => {
    if (!habit.preferredTime || !isHabitScheduledOnDate(habit, dateKey)) return [];
    const start = new Date(`${dateKey}T${habit.preferredTime}:00+03:00`);
    if (!Number.isFinite(start.getTime())) return [];
    return [{
      id: `habit:${habit.id}:${dateKey}`,
      title: habit.name,
      date: dateKey,
      startTime: habit.preferredTime,
      endTime: addMinutes(start, 30),
      color: 'green' as const,
      category: 'Habit',
      recurrence: 'none' as const,
      source: 'habit' as const,
      sourceId: habit.id,
      completed: (habit.records ?? []).some((record) => record.date === dateKey && record.completed),
    }];
  });

  return [...eventItems, ...taskItems, ...habitItems].sort((a, b) => a.startTime.localeCompare(b.startTime));
}
