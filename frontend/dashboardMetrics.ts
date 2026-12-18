import { getKenyaDateKey } from './kenyaTime';
import type { Habit, Task } from './types';

export interface DailyProgress {
  completed: number;
  total: number;
  percentage: number | null;
  completedTasks: number;
  tasksDueToday: number;
  completedHabits: number;
  habitsTracked: number;
}

function getValidDueDate(task: Task): Date | null {
  if (!task.dueAt) return null;
  const date = new Date(task.dueAt);
  return Number.isFinite(date.getTime()) ? date : null;
}

export function getDailyProgress(tasks: Task[], habits: Habit[], now: Date): DailyProgress {
  const todayKey = getKenyaDateKey(now);
  const tasksDueToday = tasks.filter((task) => {
    const dueDate = getValidDueDate(task);
    return dueDate !== null && getKenyaDateKey(dueDate) === todayKey;
  });
  const completedTasks = tasksDueToday.filter((task) => task.completed).length;
  const completedHabits = habits.filter((habit) => habit.completedToday).length;
  const total = tasksDueToday.length + habits.length;
  const completed = completedTasks + completedHabits;

  return {
    completed,
    total,
    percentage: total ? Math.round((completed / total) * 100) : null,
    completedTasks,
    tasksDueToday: tasksDueToday.length,
    completedHabits,
    habitsTracked: habits.length,
  };
}

function getUrgencyRank(task: Task, now: Date): number {
  const dueDate = getValidDueDate(task);
  if (!dueDate) return task.priority === 'High' ? 2 : 4;
  if (dueDate.getTime() < now.getTime()) return 0;
  if (getKenyaDateKey(dueDate) === getKenyaDateKey(now)) return 1;
  if (dueDate.getTime() - now.getTime() <= 7 * 24 * 60 * 60 * 1000) return 2;
  return 3;
}

export function getPriorityTasks(tasks: Task[], now: Date, limit = 5): Task[] {
  return tasks
    .filter((task) => !task.completed)
    .sort((left, right) => {
      const urgencyDifference = getUrgencyRank(left, now) - getUrgencyRank(right, now);
      if (urgencyDifference) return urgencyDifference;

      const leftPriority = left.priority === 'High' ? 0 : left.priority === 'Normal' ? 1 : 2;
      const rightPriority = right.priority === 'High' ? 0 : right.priority === 'Normal' ? 1 : 2;
      if (leftPriority !== rightPriority) return leftPriority - rightPriority;

      return (getValidDueDate(left)?.getTime() ?? Number.POSITIVE_INFINITY)
        - (getValidDueDate(right)?.getTime() ?? Number.POSITIVE_INFINITY);
    })
    .slice(0, limit);
}
