import assert from 'node:assert/strict';
import test from 'node:test';
import { getDailyProgress, getPriorityTasks } from './dashboardMetrics';
import type { Habit, Task } from './types';

test('calculates daily progress from tasks due on Kenya date and habits completed today', () => {
  const tasks: Task[] = [
    { id: 'due-done', title: 'Done today', completed: true, dueAt: '2026-12-18T10:00:00.000Z' },
    { id: 'due-open', title: 'Open today', completed: false, dueAt: '2026-12-18T18:00:00.000Z' },
    { id: 'another-day', title: 'Not due today', completed: false, dueAt: '2026-12-19T10:00:00.000Z' },
  ];
  const habits: Habit[] = [
    { id: 'habit-done', name: 'Walk', percentage: 40, color: '#0ff', streakDays: 2, completedToday: true },
    { id: 'habit-open', name: 'Read', percentage: 70, color: '#f0f', streakDays: 4, completedToday: false },
  ];

  assert.deepEqual(getDailyProgress(tasks, habits, new Date('2026-12-18T12:00:00.000Z')), {
    completed: 2,
    total: 4,
    percentage: 50,
    completedTasks: 1,
    tasksDueToday: 2,
    completedHabits: 1,
    habitsTracked: 2,
  });
});

test('returns no daily percentage when no tasks or habits are tracked', () => {
  assert.equal(getDailyProgress([], [], new Date('2026-12-18T12:00:00.000Z')).percentage, null);
});

test('orders incomplete tasks by overdue status, deadline, and priority', () => {
  const tasks: Task[] = [
    { id: 'normal', title: 'No deadline', completed: false, priority: 'Normal' },
    { id: 'high-no-date', title: 'High priority', completed: false, priority: 'High' },
    { id: 'due-today', title: 'Due today', completed: false, priority: 'Low', dueAt: '2026-12-18T15:00:00.000Z' },
    { id: 'overdue', title: 'Overdue', completed: false, priority: 'Normal', dueAt: '2026-12-18T08:00:00.000Z' },
    { id: 'completed', title: 'Already done', completed: true, priority: 'High' },
  ];

  assert.deepEqual(
    getPriorityTasks(tasks, new Date('2026-12-18T12:00:00.000Z')).map((task) => task.id),
    ['overdue', 'due-today', 'high-no-date', 'normal'],
  );
});
