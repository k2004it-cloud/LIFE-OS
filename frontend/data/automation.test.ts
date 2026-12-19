import assert from 'node:assert/strict';
import test from 'node:test';
import { getAutomationCandidates, getDueWorkflowReminders } from './automation';
import { createEmptyFinance } from './emptyState';
import type { CalendarEvent, Goal, Habit, PersonalWorkflow, Task } from '../types';

const now = new Date('2026-12-19T06:00:00.000Z');
const tasks: Task[] = [
  { id: 'due', title: 'Submit report', completed: false, dueAt: '2026-12-19T11:00:00+03:00' },
  { id: 'done', title: 'Already done', completed: true, dueAt: '2026-12-19T11:00:00+03:00' },
  { id: 'later', title: 'Next month', completed: false, dueAt: '2027-01-19T11:00:00+03:00' },
];

test('deadline automations include only incomplete tasks due in the next 24 hours', () => {
  const candidates = getAutomationCandidates({ tasks, events: [], habits: [], goals: [], finance: createEmptyFinance() }, now);
  const deadlineItems = candidates.filter((item) => item.ruleId === 'deadline-reminders');
  assert.equal(deadlineItems.length, 1);
  assert.equal(deadlineItems[0].sourceKey, 'deadline:due:2026-12-19T08:00:00.000Z');
});

test('daily briefing uses recorded workspace counts and stable daily keys', () => {
  const events: CalendarEvent[] = [{ id: 'event', title: 'Class', date: '2026-12-19', startTime: '10:00', endTime: '11:00', color: 'blue' }];
  const habits: Habit[] = [{ id: 'habit', name: 'Read', percentage: 30, streakDays: 0, color: '#fff', completedToday: false }];
  const candidates = getAutomationCandidates({ tasks, events, habits, goals: [], finance: createEmptyFinance() }, now);
  const briefing = candidates.find((item) => item.ruleId === 'daily-briefing');
  assert.equal(briefing?.sourceKey, 'briefing:2026-12-19');
  assert.match(briefing?.description ?? '', /1 scheduled event/);
  assert.match(briefing?.description ?? '', /1 habit still/);
});

test('goal pace automations do not appear without a reliable dated risk insight', () => {
  const goals: Goal[] = [{ id: 'goal', title: 'Learn guitar', percentage: 10, type: 'degree' }];
  const candidates = getAutomationCandidates({ tasks: [], events: [], habits: [], goals, finance: createEmptyFinance() }, now);
  assert.equal(candidates.some((item) => item.ruleId === 'goal-progress'), false);
});

test('monthly financial summary uses recorded transactions from the prior month', () => {
  const finance = createEmptyFinance();
  finance.transactions = [
    { id: 'income', type: 'income', amount: 20_000, currency: 'KSh', description: 'Pay', category: 'Work', date: '2026-11-05', createdAt: '2026-11-05T09:00:00Z' },
    { id: 'expense', type: 'expense', amount: 4_000, currency: 'KSh', description: 'Food', category: 'Food', date: '2026-11-06', createdAt: '2026-11-06T09:00:00Z' },
  ];
  const candidates = getAutomationCandidates({ tasks: [], events: [], habits: [], goals: [], finance }, now);
  const summary = candidates.find((item) => item.ruleId === 'monthly-financial-summary');
  assert.equal(summary?.sourceKey, 'monthly-summary:2026-11');
  assert.match(summary?.description ?? '', /20,000 income and KSh 4,000 expenses across 2 entries/);
});

test('workflow reminders respect schedule, workspace time, and once-per-day prompts', () => {
  const workflows: PersonalWorkflow[] = [
    { id: 'daily', name: 'Morning', description: '', schedule: 'daily', scheduledTime: '08:30', scheduledDay: 1, enabled: true, steps: [{ id: 's1', title: 'Tasks', destination: 'Tasks' }], completedDates: [], completedStepIds: [] },
    { id: 'weekly', name: 'Weekly', description: '', schedule: 'weekly', scheduledTime: '08:00', scheduledDay: 6, enabled: true, steps: [{ id: 's2', title: 'Reports', destination: 'Reports' }], completedDates: [], completedStepIds: [] },
    { id: 'already', name: 'Already prompted', description: '', schedule: 'daily', scheduledTime: '08:00', scheduledDay: 1, enabled: true, steps: [{ id: 's3', title: 'Tasks', destination: 'Tasks' }], completedDates: [], completedStepIds: [], lastPromptedDate: '2026-12-19' },
    { id: 'manual', name: 'Manual', description: '', schedule: 'manual', scheduledTime: '08:00', scheduledDay: 1, enabled: true, steps: [{ id: 's4', title: 'Tasks', destination: 'Tasks' }], completedDates: [], completedStepIds: [] },
  ];
  assert.deepEqual(getDueWorkflowReminders(workflows, now).map((workflow) => workflow.id), ['daily', 'weekly']);
});
