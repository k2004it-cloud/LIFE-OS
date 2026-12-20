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
  assert.equal(state.intelligence.aiEnabled, true);
  assert.equal(state.intelligence.popupNotifications, true);
  assert.equal(state.intelligence.alarmSound, 'lifeos');
  assert.deepEqual(state.intelligence.alarms, []);
  assert.equal(state.intelligence.automationRules.every((rule) => !rule.enabled), true);
  assert.deepEqual(state.intelligence.activityEvents, []);
  assert.equal(state.personalization.theme.mode, 'dark');
  assert.equal(state.personalization.theme.highContrast, false);
  assert.equal(state.personalization.general.timeZone, 'Africa/Nairobi');
  assert.equal(state.personalization.general.focusMinutes, 25);
  assert.equal(state.personalization.layouts.length >= 5, true);
});

test('persists and validates high contrast display preferences', () => {
  const saved = normalizeWorkspaceState({ personalization: { theme: { highContrast: true } } });
  assert.equal(saved.personalization.theme.highContrast, true);
  assert.throws(() => normalizeWorkspaceState({ personalization: { theme: { highContrast: 'yes' } } }), /theme contains unsupported settings/);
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
  assert.equal(state.intelligence.notificationFrequency, 'immediate');
  assert.equal(state.intelligence.popupNotifications, true);
  assert.deepEqual(state.intelligence.alarms, []);
  assert.equal(state.personalization.activeModeId, 'mode-personal');
});

test('normalizes saved in-app alarm schedules and rejects invalid alarm times', () => {
  const state = normalizeWorkspaceState({ intelligence: { alarms: [{ id: 'alarm-1', label: 'Wake up', time: '06:45', weekdays: [1, 3, 5, 3], enabled: true }] } });
  assert.deepEqual(state.intelligence.alarms, [{ id: 'alarm-1', label: 'Wake up', time: '06:45', weekdays: [1, 3, 5], enabled: true }]);
  assert.throws(() => normalizeWorkspaceState({ intelligence: { alarms: [{ id: 'alarm-1', label: 'Bad alarm', time: '25:90', weekdays: [1], enabled: true }] } }), /invalid schedule/);
});

test('preserves selectable alarm tones and falls back from the legacy classic key', () => {
  assert.equal(normalizeWorkspaceState({ intelligence: { alarmSound: 'digital' } }).intelligence.alarmSound, 'digital');
  assert.equal(normalizeWorkspaceState({ intelligence: { alarmSound: 'device' } }).intelligence.alarmSound, 'device');
  assert.equal(normalizeWorkspaceState({ intelligence: { alarmSound: 'classic' } }).intelligence.alarmSound, 'lifeos');
});

test('normalizes workflow schedules and preserves valid daily progress', () => {
  const state = normalizeWorkspaceState({
    personalization: {
      workflows: [{
        id: 'routine', name: 'Study', schedule: 'daily', scheduledTime: '08:30', scheduledDay: 1, enabled: true,
        steps: [{ id: 'step-1', title: 'Review tasks', destination: 'Tasks' }],
        completedDates: ['2026-12-18'], progressDate: '2026-12-19', completedStepIds: ['step-1', 'unknown'],
      }],
    },
  });
  assert.deepEqual(state.personalization.workflows[0].completedStepIds, ['step-1']);
  assert.equal(state.personalization.workflows[0].progressDate, '2026-12-19');
});

test('rejects an invalid saved workspace time zone', () => {
  assert.throws(() => normalizeWorkspaceState({ personalization: { general: { timeZone: 'Not/A_Zone' } } }), /timeZone must be a valid time zone/);
});

test('reports malformed saved collections instead of silently replacing user data', () => {
  assert.throws(
    () => normalizeWorkspaceState({ tasks: {} }),
    /tasks must be a list/,
  );
});
