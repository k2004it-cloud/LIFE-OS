export type Priority = 'High' | 'Normal' | 'Low';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority?: Priority;
  dueTime?: string;
  dueAt?: string;
  reminderEnabled?: boolean;
}

export interface CalendarEvent {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  color: 'blue' | 'green' | 'purple' | 'orange';
  category?: string;
  date?: string;
  recurrence?: 'none' | 'daily' | 'weekly';
}

export interface Habit {
  id: string;
  name: string;
  percentage: number;
  color: string;
  streakDays: number;
  completedToday: boolean;
}

export interface Goal {
  id: string;
  title: string;
  percentage: number;
  type: 'degree' | 'savings';
  targetDate?: string;
}

export interface FinancialData {
  currency: string;
  currentSavings: string;
  monthGrowth: string;
  income: string;
  expenses: string;
  savings: string;
  chartPoints: { label: string; amount: number }[];
}

export interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  time: string;
}

export interface LifeProfile {
  ageRange: string;
  role: string;
  primaryGoal: string;
  biggestChallenge: string;
  dailyRhythm: string;
  supportAreas: string[];
  preferredCheckIn: string;
  onboardingComplete: boolean;
}

export type NavItem =
  | 'Dashboard'
  | 'Tasks'
  | 'Calendar'
  | 'Habits'
  | 'Finance'
  | 'Goals'
  | 'AI Assistant'
  | 'Reports'
  | 'Settings'
  | 'Help & Support';
