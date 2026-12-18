import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptyWorkspaceState } from './data/emptyState';

test('creates a clean workspace with no demo records', () => {
  const state = createEmptyWorkspaceState();
  assert.deepEqual(state.tasks, []);
  assert.deepEqual(state.events, []);
  assert.deepEqual(state.habits, []);
  assert.deepEqual(state.goals, []);
  assert.equal(state.finance.income, '0');
  assert.equal(state.finance.expenses, '0');
  assert.deepEqual(state.finance.chartPoints, []);
});

test('returns independent collections for separate accounts', () => {
  const first = createEmptyWorkspaceState();
  const second = createEmptyWorkspaceState();
  assert.notEqual(first.tasks, second.tasks);
  assert.notEqual(first.profile.supportAreas, second.profile.supportAreas);
  assert.notEqual(first.finance.chartPoints, second.finance.chartPoints);
});
