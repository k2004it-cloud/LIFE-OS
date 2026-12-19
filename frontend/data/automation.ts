import type { CalendarEvent, FinancialData, Goal, Habit, Task, AutomationKind, NotificationCategory, PersonalWorkflow } from '../types';
import { getKenyaClockKey, getKenyaDateKey } from '../kenyaTime';
import { buildLifeInsights } from './intelligence';
import { doesRecurrenceOccurOnDate, getFinanceSummary, getHabitAnalytics, getTaskDueAtOnDate, isTaskCompletedOnDate } from './moduleMetrics';

export interface AutomationCandidate {
  ruleId: AutomationKind;
  sourceKey: string;
  category: NotificationCategory;
  title: string;
  description: string;
}

export function getDueWorkflowReminders(workflows: PersonalWorkflow[], now = new Date()): PersonalWorkflow[] {
  const today = getKenyaDateKey(now);
  const clock = getKenyaClockKey(now);
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  return workflows.filter((workflow) => workflow.enabled
    && workflow.schedule !== 'manual'
    && workflow.scheduledTime <= clock
    && workflow.lastPromptedDate !== today
    && (workflow.schedule !== 'weekly' || workflow.scheduledDay === weekday));
}

function shiftDateKey(key: string, amount: number): string {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function getWeekKey(today: string): string {
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
}

function getPreviousMonthKey(today: string): string {
  const date = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() - 1);
  return date.toISOString().slice(0, 7);
}

export function getAutomationCandidates(
  data: { tasks: Task[]; events: CalendarEvent[]; habits: Habit[]; goals: Goal[]; finance: FinancialData },
  now = new Date(),
): AutomationCandidate[] {
  const today = getKenyaDateKey(now);
  const clock = getKenyaClockKey(now);
  const candidates: AutomationCandidate[] = [];

  for (const task of data.tasks) {
    if (!task.dueAt) continue;
    const recurring = Boolean(task.recurrence && task.recurrence !== 'none');
    let dueAt: Date | null = null;
    let dueKey = today;
    for (const offset of [0, 1]) {
      const dateKey = shiftDateKey(today, offset);
      if (isTaskCompletedOnDate(task, dateKey)) continue;
      const occurrence = recurring ? getTaskDueAtOnDate(task, dateKey) : new Date(task.dueAt);
      if (!occurrence || !Number.isFinite(occurrence.getTime())) continue;
      if (!recurring && offset > 0) continue;
      const hoursUntilDue = (occurrence.getTime() - now.getTime()) / 3_600_000;
      if (hoursUntilDue >= 0 && hoursUntilDue <= 24) {
        dueAt = occurrence;
        dueKey = dateKey;
        break;
      }
    }
    if (dueAt) candidates.push({
      ruleId: 'deadline-reminders', category: 'tasks',
      sourceKey: `deadline:${task.id}:${dueAt.toISOString()}`,
      title: `Deadline approaching: ${task.title}`,
      description: `This task is due ${dueKey === today ? 'today' : 'tomorrow'}${task.dueTime ? ` at ${task.dueTime}` : ''}. Review the plan and make time if needed.`,
    });
  }

  if (clock >= '08:00') {
    const dueToday = data.tasks.filter((task) => task.dueAt && !isTaskCompletedOnDate(task, today) && getTaskDueAtOnDate(task, today));
    const eventCount = data.events.filter((event) => event.date && doesRecurrenceOccurOnDate(event.date, event.recurrence, today, event.recurrenceUntil)).length;
    const remainingHabits = data.habits.filter((habit) => !getHabitAnalytics(habit, now).completedToday).length;
    candidates.push({
      ruleId: 'daily-briefing', category: 'briefing', sourceKey: `briefing:${today}`,
      title: 'Your LifeOS daily briefing',
      description: `${dueToday.length} task${dueToday.length === 1 ? '' : 's'} due today, ${eventCount} scheduled event${eventCount === 1 ? '' : 's'}, and ${remainingHabits} habit${remainingHabits === 1 ? '' : 's'} still to check in on.`,
    });
  }

  if (clock >= '20:00') {
    for (const habit of data.habits.filter((item) => !item.completedToday)) candidates.push({
      ruleId: 'habit-checkin', category: 'habits', sourceKey: `habit:${habit.id}:${today}`,
      title: `Habit check-in: ${habit.name}`,
      description: 'You have not marked this habit complete today. You can check it off or adjust the routine to fit your day.',
    });
  }

  for (const insight of buildLifeInsights(data, now)) {
    if (insight.area === 'finance' && insight.id.startsWith('budget-')) candidates.push({
      ruleId: 'budget-alerts', category: 'finance', sourceKey: `budget:${today.slice(0, 7)}:${insight.id}`,
      title: insight.title, description: insight.explanation,
    });
    if (insight.area === 'goals' && insight.id.startsWith('goal-risk-')) candidates.push({
      ruleId: 'goal-progress', category: 'goals', sourceKey: `goal:${getWeekKey(today)}:${insight.id}`,
      title: insight.title, description: insight.explanation,
    });
  }
  const summaryMonth = getPreviousMonthKey(today);
  const monthTransactions = data.finance.transactions?.filter((transaction) => transaction.date.slice(0, 7) === summaryMonth) ?? [];
  if (monthTransactions.length) {
    const summary = getFinanceSummary(data.finance, summaryMonth);
    candidates.push({
      ruleId: 'monthly-financial-summary', category: 'finance', sourceKey: `monthly-summary:${summaryMonth}`,
      title: `Your ${summaryMonth} money summary`,
      description: `Recorded transactions show ${data.finance.currency} ${summary.monthlyIncome.toLocaleString()} income and ${data.finance.currency} ${summary.monthlyExpenses.toLocaleString()} expenses across ${monthTransactions.length} entries. These are recorded totals, not a forecast.`,
    });
  }
  return candidates;
}
