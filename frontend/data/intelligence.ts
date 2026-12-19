import type { ActivityEvent, CalendarEvent, FinancialData, Goal, Habit, Task } from '../types';
import { doesRecurrenceOccurOnDate, getFinanceSummary, getGoalProgress, isTaskCompletedOnDate } from './moduleMetrics';
import { getKenyaDateKey } from '../kenyaTime';

export type InsightArea = 'tasks' | 'calendar' | 'habits' | 'finance' | 'goals' | 'reports';
export type InsightLevel = 'urgent' | 'watch' | 'info';

export interface LifeInsight {
  id: string;
  area: InsightArea;
  level: InsightLevel;
  title: string;
  explanation: string;
  action: string;
}

function dateKeyOffset(days: number, today: string): string {
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function getTaskDueKey(task: Task): string | null {
  if (!task.dueAt) return null;
  const date = new Date(task.dueAt);
  return Number.isFinite(date.getTime()) ? getKenyaDateKey(date) : null;
}

function dayDifference(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

export function buildLifeInsights(
  data: { tasks: Task[]; events: CalendarEvent[]; habits: Habit[]; goals: Goal[]; finance: FinancialData; activityEvents?: ActivityEvent[] },
  now = new Date(),
): LifeInsight[] {
  const today = getKenyaDateKey(now);
  const insights: LifeInsight[] = [];

  const shift = (offset: number) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };
  const productivityHistory = data.activityEvents ?? [];
  const recentWindowStart = shift(-6);
  const previousWindowStart = shift(-13);
  const firstCompletion = productivityHistory.filter((item) => item.action === 'completed').map((item) => getKenyaDateKey(new Date(item.occurredAt))).sort()[0];
  if (firstCompletion && firstCompletion <= previousWindowStart) {
    const recentCount = productivityHistory.filter((item) => item.action === 'completed' && getKenyaDateKey(new Date(item.occurredAt)) >= recentWindowStart && getKenyaDateKey(new Date(item.occurredAt)) <= today).length;
    const previousCount = productivityHistory.filter((item) => item.action === 'completed' && getKenyaDateKey(new Date(item.occurredAt)) >= previousWindowStart && getKenyaDateKey(new Date(item.occurredAt)) < recentWindowStart).length;
    if (previousCount >= 3 && recentCount <= previousCount * 0.7) insights.push({
      id: 'productivity-dip', area: 'reports', level: 'watch', title: 'Fewer tasks were completed this week',
      explanation: `LifeOS recorded ${recentCount} task completions in the last 7 days, compared with ${previousCount} the week before. This counts tasks completed here, not effort or work outside LifeOS.`,
      action: 'View progress',
    });
  }

  const recentCompletions = productivityHistory.filter((item) => item.action === 'completed' && dayDifference(getKenyaDateKey(new Date(item.occurredAt)), today) >= 0 && dayDifference(getKenyaDateKey(new Date(item.occurredAt)), today) < 30);
  const completionPeriods = new Map<string, number>();
  for (const item of recentCompletions) {
    const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', hourCycle: 'h23' }).format(new Date(item.occurredAt)));
    const period = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 17 ? 'afternoon' : hour >= 17 && hour < 22 ? 'evening' : 'late night';
    completionPeriods.set(period, (completionPeriods.get(period) ?? 0) + 1);
  }
  const strongestPeriod = [...completionPeriods].sort((a, b) => b[1] - a[1]);
  if (recentCompletions.length >= 7 && strongestPeriod[0]?.[1] >= 4 && strongestPeriod[0][1] >= (strongestPeriod[1]?.[1] ?? 0) + 2) {
    insights.push({
      id: 'completion-time-pattern', area: 'reports', level: 'info',
      title: `Most task completions are logged in the ${strongestPeriod[0][0]}`,
      explanation: `${strongestPeriod[0][1]} of ${recentCompletions.length} tasks completed in LifeOS over the last 30 days were marked done in the ${strongestPeriod[0][0]}. This is a logging pattern, not proof of when you do your best work.`,
      action: 'View progress',
    });
  }

  const postponements = new Map<string, { title: string; count: number }>();
  for (const item of productivityHistory) {
    if (item.action !== 'rescheduled') continue;
    const current = postponements.get(item.entityId) ?? { title: item.entityTitle, count: 0 };
    postponements.set(item.entityId, { ...current, count: current.count + 1 });
  }
  for (const [taskId, entry] of postponements) {
    const task = data.tasks.find((item) => item.id === taskId && !item.completed);
    if (task && entry.count >= 2) insights.push({
      id: `postponed-task-${taskId}`, area: 'tasks', level: 'watch', title: `“${task.title}” has been rescheduled ${entry.count} times`,
      explanation: 'Repeatedly moving a deadline can be a sign the task needs a smaller next step, a new estimate, or a different target date.',
      action: 'Review task',
    });
  }
  const incomplete = data.tasks.filter((task) => !isTaskCompletedOnDate(task, today));
  const overdue = incomplete.filter((task) => {
    if (task.recurrence && task.recurrence !== 'none') return false;
    const due = getTaskDueKey(task);
    return due !== null && due < today;
  });
  if (overdue.length) {
    insights.push({
      id: 'overdue-tasks', area: 'tasks', level: 'urgent',
      title: `${overdue.length} task${overdue.length === 1 ? '' : 's'} overdue`,
      explanation: `Based on the due dates recorded, ${overdue.slice(0, 2).map((task) => `“${task.title}”`).join(' and ')}${overdue.length > 2 ? ' and others' : ''} need attention.`,
      action: 'Review tasks',
    });
  }

  const nextThreeDays = new Set([0, 1, 2, 3].map((offset) => dateKeyOffset(offset, today)));
  const upcoming = incomplete.filter((task) => {
    const due = getTaskDueKey(task);
    return due !== null && nextThreeDays.has(due);
  });
  if (upcoming.length >= 4) {
    insights.push({
      id: 'near-term-workload', area: 'tasks', level: 'watch',
      title: `${upcoming.length} tasks due in the next 3 days`,
      explanation: 'Several recorded deadlines are close together. Check whether the plan fits the time you have.',
      action: 'Plan tasks',
    });
  }

  for (let offset = 0; offset < 7; offset += 1) {
    const dateKey = dateKeyOffset(offset, today);
    const sortedEvents = data.events.filter((event) => event.date && event.startTime && event.endTime && doesRecurrenceOccurOnDate(event.date, event.recurrence, dateKey, event.recurrenceUntil)).sort((a, b) => a.startTime.localeCompare(b.startTime));
    const previous = sortedEvents.find((event, index) => index > 0 && event.startTime < sortedEvents[index - 1].endTime);
    if (previous) {
      const index = sortedEvents.indexOf(previous);
      const prior = sortedEvents[index - 1];
      insights.push({
        id: `calendar-conflict-${dateKey}-${prior.id}-${previous.id}`,
        area: 'calendar', level: 'watch', title: `Possible calendar overlap ${offset === 0 ? 'today' : `on ${dateKey}`}`,
        explanation: `“${prior.title}” and “${previous.title}” overlap based on their saved times.`,
        action: 'Review calendar',
      });
      break;
    }
  }

  const habitChanges = data.habits.flatMap((habit) => {
    const records = habit.records ?? [];
    const recentDates = new Set(Array.from({ length: 7 }, (_, index) => dateKeyOffset(-index, today)));
    const previousDates = new Set(Array.from({ length: 7 }, (_, index) => dateKeyOffset(-7 - index, today)));
    const recent = records.filter((record) => recentDates.has(record.date));
    const previous = records.filter((record) => previousDates.has(record.date));
    if (recent.length < 4 || previous.length < 4) return [];
    const recentRate = recent.filter((record) => record.completed).length / recent.length;
    const previousRate = previous.filter((record) => record.completed).length / previous.length;
    return previousRate - recentRate >= 0.3 ? [{ habit, drop: Math.round((previousRate - recentRate) * 100) }] : [];
  });
  for (const { habit, drop } of habitChanges.slice(0, 2)) {
    insights.push({
      id: `habit-consistency-${habit.id}`, area: 'habits', level: 'watch',
      title: `${habit.name} consistency has dipped`,
      explanation: `Recorded completions are down about ${drop}% compared with the previous week. A smaller routine may be easier to sustain.`,
      action: 'Review habits',
    });
  }

  const monthKey = today.slice(0, 7);
  const summary = getFinanceSummary(data.finance, monthKey);
  const monthBudgets = (data.finance.budgets ?? []).filter((budget) => budget.month === monthKey);
  for (const budget of monthBudgets) {
    const spent = summary.categoryExpenses.find((item) => item.category.toLowerCase() === budget.category.toLowerCase())?.amount ?? 0;
    const threshold = (budget.warningThreshold ?? 80) / 100;
    if (budget.amount > 0 && spent >= budget.amount * threshold) {
      const percent = Math.round((spent / budget.amount) * 100);
      insights.push({
        id: `budget-${budget.id}`, area: 'finance', level: spent >= budget.amount ? 'urgent' : 'watch',
        title: `${budget.category} spending is at ${percent}% of budget`,
        explanation: `Recorded transactions this month total ${data.finance.currency} ${spent.toLocaleString()} against a ${data.finance.currency} ${budget.amount.toLocaleString()} budget.`,
        action: 'Review finances',
      });
    }
  }

  const monthTransactions = data.finance.transactions ?? [];
  const monthNumber = Number(today.slice(5, 7));
  const firstOfMonth = new Date(`${monthKey}-01T12:00:00Z`);
  const completeMonths = Array.from({ length: 3 }, (_, index) => {
    const date = new Date(firstOfMonth);
    date.setUTCMonth(date.getUTCMonth() - (index + 1));
    return date.toISOString().slice(0, 7);
  });
  const historyTotals = completeMonths.map((key) => ({
    key,
    expense: monthTransactions.filter((entry) => entry.type === 'expense' && entry.date.slice(0, 7) === key).reduce((sum, entry) => sum + entry.amount, 0),
  })).filter((month) => month.expense > 0);
  const daysInMonth = new Date(Date.UTC(Number(today.slice(0, 4)), monthNumber, 0)).getUTCDate();
  if (historyTotals.length >= 2 && summary.monthlyExpenses > 0 && Number(today.slice(8, 10)) > 1) {
    const runRateEstimate = summary.monthlyExpenses / Number(today.slice(8, 10)) * daysInMonth;
    const historicalAverage = historyTotals.reduce((sum, month) => sum + month.expense, 0) / historyTotals.length;
    const estimate = Math.round(runRateEstimate * 0.7 + historicalAverage * 0.3);
    const budgetTotal = monthBudgets.reduce((sum, budget) => sum + budget.amount, 0);
    if (budgetTotal > 0 && estimate > budgetTotal) insights.push({
      id: 'month-end-spend-estimate', area: 'finance', level: 'watch',
      title: `Spending pace may exceed this month’s budgets`,
      explanation: `Current transactions and the last ${historyTotals.length} recorded months suggest about ${data.finance.currency} ${estimate.toLocaleString()} in expenses by month-end, versus ${data.finance.currency} ${budgetTotal.toLocaleString()} in budgets. This is an uncertain estimate, not a guaranteed outcome.`,
      action: 'Review finances',
    });
  }

  for (const goal of data.goals) {
    const progress = getGoalProgress(goal, data.finance.contributions);
    if (!goal.targetDate || progress >= 100) continue;
    const daysLeft = dayDifference(today, goal.targetDate.slice(0, 10));
    if (daysLeft < 0 || daysLeft > 90 || !goal.startDate) continue;
    const elapsedDays = Math.max(1, dayDifference(goal.startDate.slice(0, 10), today));
    const expectedProgress = Math.min(100, elapsedDays / (elapsedDays + daysLeft) * 100);
    if (progress + 15 < expectedProgress) {
      insights.push({
        id: `goal-risk-${goal.id}`, area: 'goals', level: 'watch',
        title: `“${goal.title}” may need a plan adjustment`,
        explanation: `Progress is ${progress}% with ${daysLeft} days to the target date. This is a simple pace estimate based on the dates and progress saved, not a guarantee.`,
        action: 'Review goals',
      });
    }
  }

  const order: Record<InsightLevel, number> = { urgent: 0, watch: 1, info: 2 };
  return insights.sort((a, b) => order[a.level] - order[b.level]).slice(0, 5);
}
