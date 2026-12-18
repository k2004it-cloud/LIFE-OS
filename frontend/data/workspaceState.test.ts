import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyWorkspaceState } from './emptyState';
import { normalizeWorkspaceState } from './workspaceState';

test('new workspaces start with empty ledgers and tracking history', () => {
  const state = normalizeWorkspaceState(createEmptyWorkspaceState());
  assert.deepEqual(state.tasks, []);
  assert.deepEqual(state.events, []);
  assert.deepEqual(state.habits, []);
  assert.deepEqual(state.goals, []);
  assert.deepEqual(state.finance.transactions, []);
  assert.deepEqual(state.finance.budgets, []);
  assert.deepEqual(state.finance.contributions, []);
});

test('normalizes older account data without losing saved summaries', () => {
  const state = normalizeWorkspaceState({
    tasks: [{ id: 'task-1', title: 'Study', completed: false, priority: 'Normal' }],
    events: [{ id: 'event-1', title: 'Class', startTime: '09:00', endTime: '10:00', color: 'blue', date: '2026-12-18' }],
    habits: [{ id: 'habit-1', name: 'Walk', percentage: 40, color: '#0ff', streakDays: 2, completedToday: true }],
    goals: [{ id: 'goal-1', title: 'Graduate', percentage: 20, type: 'degree' }],
    finance: {
      currency: 'KSh',
      currentSavings: '5000',
      monthGrowth: '',
      income: '12000',
      expenses: '3000',
      savings: '9000',
      chartPoints: [],
    },
  });

  assert.equal(state.tasks[0].recurrence, 'none');
  assert.deepEqual(state.tasks[0].subtasks, []);
  assert.equal(state.events[0].recurrence, 'none');
  assert.deepEqual(state.habits[0].records, []);
  assert.deepEqual(state.goals[0].milestones, []);
  assert.deepEqual(state.finance.transactions, []);
  assert.deepEqual(state.finance.legacySummary, {
    income: '12000',
    expenses: '3000',
    savings: '9000',
    currentSavings: '5000',
  });
});

test('reports malformed saved collections instead of silently replacing user data', () => {
  assert.throws(
    () => normalizeWorkspaceState({ tasks: {} }),
    /tasks must be a list/,
  );
});
