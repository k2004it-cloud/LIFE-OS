import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLifeInsights } from './intelligence';
import { createEmptyFinance } from './emptyState';
import type { ActivityEvent } from '../types';

const now = new Date('2026-12-19T09:00:00+03:00');

function activity(id: string, date: string): ActivityEvent {
  return { id, entityType: 'task', entityId: id, entityTitle: `Task ${id}`, action: 'completed', occurredAt: `${date}T09:00:00+03:00` };
}

test('productivity insight compares completed task events only after two weeks of history', () => {
  const history = [activity('old-1', '2026-12-06'), activity('old-2', '2026-12-07'), activity('old-3', '2026-12-08'), activity('old-4', '2026-12-09'), activity('new-1', '2026-12-15')];
  const insights = buildLifeInsights({ tasks: [], events: [], habits: [], goals: [], finance: createEmptyFinance(), activityEvents: history }, now);
  const productivity = insights.find((item) => item.id === 'productivity-dip');
  assert.match(productivity?.explanation ?? '', /1 task completions in the last 7 days, compared with 4/);
});

test('productivity trend stays unavailable without a full baseline history', () => {
  const insights = buildLifeInsights({ tasks: [], events: [], habits: [], goals: [], finance: createEmptyFinance(), activityEvents: [activity('recent', '2026-12-17')] }, now);
  assert.equal(insights.some((item) => item.id === 'productivity-dip'), false);
});

test('repeated deadline changes surface a task review only when reschedule history is recorded', () => {
  const task = { id: 'task', title: 'Write essay', completed: false, dueAt: '2026-12-25T09:00:00+03:00' };
  const history: ActivityEvent[] = [
    { id: 'move-1', entityType: 'task', entityId: 'task', entityTitle: task.title, action: 'rescheduled', previousDueAt: '2026-12-20T09:00:00+03:00', newDueAt: '2026-12-22T09:00:00+03:00', occurredAt: '2026-12-10T09:00:00+03:00' },
    { id: 'move-2', entityType: 'task', entityId: 'task', entityTitle: task.title, action: 'rescheduled', previousDueAt: '2026-12-22T09:00:00+03:00', newDueAt: '2026-12-25T09:00:00+03:00', occurredAt: '2026-12-12T09:00:00+03:00' },
  ];
  const insights = buildLifeInsights({ tasks: [task], events: [], habits: [], goals: [], finance: createEmptyFinance(), activityEvents: history }, now);
  assert.match(insights.find((item) => item.id === 'postponed-task-task')?.title ?? '', /rescheduled 2 times/);
});

test('end-of-month expense estimates require multiple completed months and compare with budgets', () => {
  const finance = createEmptyFinance();
  finance.budgets = [{ id: 'budget', month: '2026-12', category: 'Household', amount: 16_000, warningThreshold: 90 }];
  finance.transactions = [
    ...[
      ['2026-10-04', 10_000], ['2026-11-08', 10_000], ['2026-12-02', 12_000],
    ].map(([date, amount], index) => ({ id: `expense-${index}`, type: 'expense' as const, amount: Number(amount), currency: 'KSh', description: 'Recorded expense', category: 'Household', date: String(date), createdAt: `${date}T12:00:00Z` })),
  ];
  const insights = buildLifeInsights({ tasks: [], events: [], habits: [], goals: [], finance }, now);
  assert.match(insights.find((item) => item.id === 'month-end-spend-estimate')?.explanation ?? '', /uncertain estimate/);
});

test('expense projection is omitted when there is not enough historical data', () => {
  const finance = createEmptyFinance();
  finance.transactions = [{ id: 'current', type: 'expense', amount: 12_000, currency: 'KSh', description: 'Recorded expense', category: 'Household', date: '2026-12-02', createdAt: '2026-12-02T12:00:00Z' }];
  finance.budgets = [{ id: 'budget', month: '2026-12', category: 'Household', amount: 16_000 }];
  const insights = buildLifeInsights({ tasks: [], events: [], habits: [], goals: [], finance }, now);
  assert.equal(insights.some((item) => item.id === 'month-end-spend-estimate'), false);
});
