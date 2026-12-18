import assert from 'node:assert/strict';
import test from 'node:test';
import { getCalendarItemsOnDate, getFinanceSummary, getGoalProgress, getHabitAnalytics, getTaskSummary, doesRecurrenceOccurOnDate, isTaskCompletedOnDate } from './moduleMetrics';
import type { CalendarEvent, FinancialData, Goal, Habit, Task } from '../types';

test('summarizes task completion and dated work using the Kenya calendar day', () => {
  const tasks: Task[] = [
    { id: 'done', title: 'Done', completed: true, dueAt: '2026-12-18T07:00:00.000Z' },
    { id: 'today', title: 'Today', completed: false, dueAt: '2026-12-18T10:00:00.000Z' },
    { id: 'late', title: 'Late', completed: false, dueAt: '2026-12-17T10:00:00.000Z' },
    { id: 'future', title: 'Future', completed: false, dueAt: '2026-12-19T10:00:00.000Z' },
    { id: 'undated', title: 'Undated', completed: false },
  ];

  assert.deepEqual(getTaskSummary(tasks, new Date('2026-12-18T12:00:00.000Z')), {
    total: 5,
    completed: 1,
    pending: 4,
    overdue: 1,
    dueToday: 2,
    upcoming: 1,
    completionPercentage: 20,
  });
});

test('derives habit streaks and consistency from dated records, not legacy counters', () => {
  const habit: Habit = {
    id: 'walk',
    name: 'Walk',
    percentage: 80,
    color: '#0ff',
    streakDays: 99,
    completedToday: true,
    frequency: 'daily',
    records: [
      { date: '2026-12-16', value: 1, completed: true },
      { date: '2026-12-17', value: 1, completed: true },
      { date: '2026-12-18', value: 1, completed: true },
    ],
  };
  const stats = getHabitAnalytics(habit, new Date('2026-12-18T12:00:00.000Z'));

  assert.equal(stats.currentStreak, 3);
  assert.equal(stats.longestStreak, 3);
  assert.equal(stats.weeklyConsistency, 43);
  assert.equal(stats.monthlyConsistency, 10);
  assert.equal(stats.completedToday, true);
});

test('uses completed milestones as goal progress when milestones are present', () => {
  const goal: Goal = {
    id: 'goal',
    title: 'Finish course',
    percentage: 90,
    type: 'degree',
    milestones: [
      { id: 'one', title: 'Module one', completed: true },
      { id: 'two', title: 'Module two', completed: false },
    ],
  };
  assert.equal(getGoalProgress(goal), 50);
});

test('calculates balances and monthly categories from recorded transactions', () => {
  const finance: FinancialData = {
    currency: 'KSh',
    currentSavings: '0',
    monthGrowth: '',
    income: '0',
    expenses: '0',
    savings: '0',
    chartPoints: [],
    transactions: [
      { id: 'salary', type: 'income', amount: 50000, currency: 'KSh', description: 'Salary', category: 'Salary', date: '2026-12-01', createdAt: '2026-12-01T08:00:00Z' },
      { id: 'food', type: 'expense', amount: 5000, currency: 'KSh', description: 'Groceries', category: 'Food', date: '2026-12-05', createdAt: '2026-12-05T08:00:00Z' },
    ],
    budgets: [],
    contributions: [],
  };
  const summary = getFinanceSummary(finance, '2026-12');

  assert.equal(summary.income, 50000);
  assert.equal(summary.expenses, 5000);
  assert.equal(summary.currentBalance, 45000);
  assert.equal(summary.monthlyIncome, 50000);
  assert.deepEqual(summary.categoryExpenses, [{ category: 'Food', amount: 5000 }]);
  assert.equal(summary.usesLegacySummary, false);
});

test('matches recurring calendar items to their scheduled dates and end date', () => {
  assert.equal(doesRecurrenceOccurOnDate('2026-12-04', 'weekly', '2026-12-18'), true);
  assert.equal(doesRecurrenceOccurOnDate('2026-12-04', 'weekly', '2026-12-19'), false);
  assert.equal(doesRecurrenceOccurOnDate('2026-12-04', 'weekly', '2026-12-25', '2026-12-20'), false);
  assert.equal(doesRecurrenceOccurOnDate('2026-12-04', 'monthly', '2027-01-04'), true);
});

test('creates calendar occurrences for recurring events, tasks, and timed habits', () => {
  const events: CalendarEvent[] = [
    { id: 'class', title: 'Class', startTime: '08:00', endTime: '09:00', color: 'blue', date: '2026-12-04', recurrence: 'weekly' },
  ];
  const tasks: Task[] = [
    { id: 'report', title: 'Write report', completed: false, dueAt: '2026-12-04T07:00:00.000Z', recurrence: 'weekly' },
  ];
  const habits: Habit[] = [
    { id: 'exercise', name: 'Exercise', percentage: 0, color: '#0f0', streakDays: 0, completedToday: false, frequency: 'weekly', startDate: '2026-12-04', preferredTime: '06:00' },
  ];

  const occurrences = getCalendarItemsOnDate(events, tasks, habits, '2026-12-18');
  assert.deepEqual(occurrences.map((item) => item.source), ['habit', 'event', 'task']);
  assert.equal(occurrences[2].startTime, '10:00 EAT');
});

test('tracks a recurring task completion for one occurrence only', () => {
  const task: Task = {
    id: 'daily',
    title: 'Journal',
    completed: false,
    recurrence: 'daily',
    completedOccurrences: ['2026-12-17'],
  };
  assert.equal(isTaskCompletedOnDate(task, '2026-12-17'), true);
  assert.equal(isTaskCompletedOnDate(task, '2026-12-18'), false);
});

test('derives savings-goal progress from linked contributions', () => {
  const goal: Goal = { id: 'trip', title: 'Save for trip', percentage: 0, type: 'savings', targetValue: 10000 };
  assert.equal(getGoalProgress(goal, [{ id: 'save-1', goalId: 'trip', amount: 2500, date: '2026-12-18' }]), 25);
});
