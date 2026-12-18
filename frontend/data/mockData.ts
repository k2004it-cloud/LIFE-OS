import { CalendarEvent, FinancialData, Goal, Habit, Task } from '../types';

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Complete project report',
    completed: true,
  },
  {
    id: 'task-2',
    title: 'Review NextMind proposal',
    completed: true,
  },
  {
    id: 'task-3',
    title: 'Study for ERE 3204 exam',
    completed: false,
    priority: 'High',
  },
  {
    id: 'task-4',
    title: 'Update budget plan',
    completed: false,
    priority: 'Normal',
  },
  {
    id: 'task-5',
    title: 'Plan media house trip',
    completed: false,
    priority: 'Low',
  },
];

export const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: 'ev-1',
    startTime: '08:00',
    endTime: '10:00',
    title: 'Lecture: Communication',
    color: 'blue',
  },
  {
    id: 'ev-2',
    startTime: '12:00',
    endTime: '13:00',
    title: 'Lunch Break',
    color: 'green',
  },
  {
    id: 'ev-3',
    startTime: '14:00',
    endTime: '16:00',
    title: 'Project Meeting',
    color: 'purple',
  },
  {
    id: 'ev-4',
    startTime: '19:00',
    endTime: '20:00',
    title: 'Gym & Fitness',
    color: 'orange',
  },
];

export const INITIAL_HABITS: Habit[] = [
  {
    id: 'habit-1',
    name: 'Exercise',
    percentage: 92,
    color: '#00d2b4',
    streakDays: 14,
    completedToday: true,
  },
  {
    id: 'habit-2',
    name: 'Read',
    percentage: 78,
    color: '#0052cc',
    streakDays: 8,
    completedToday: true,
  },
  {
    id: 'habit-3',
    name: 'Drink Water',
    percentage: 85,
    color: '#10b981',
    streakDays: 21,
    completedToday: true,
  },
  {
    id: 'habit-4',
    name: 'Meditate',
    percentage: 70,
    color: '#f59e0b',
    streakDays: 6,
    completedToday: false,
  },
];

export const INITIAL_GOALS: Goal[] = [
  {
    id: 'goal-1',
    title: 'Complete Degree',
    percentage: 75,
    type: 'degree',
  },
  {
    id: 'goal-2',
    title: 'Save KSh 50,000',
    percentage: 60,
    type: 'savings',
  },
];

export const INITIAL_FINANCE: FinancialData = {
  currency: 'KSh',
  currentSavings: '12,450',
  monthGrowth: '+12% this month',
  income: '28,000',
  expenses: '15,550',
  savings: '12,450',
  chartPoints: [
    { label: 'Week 1', amount: 3200 },
    { label: 'Week 2', amount: 5600 },
    { label: 'Week 3', amount: 8900 },
    { label: 'Week 4', amount: 12450 },
  ],
};
