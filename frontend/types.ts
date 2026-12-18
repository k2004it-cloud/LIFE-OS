export type Priority = 'Urgent' | 'High' | 'Medium' | 'Normal' | 'Low';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskAttachment {
  id: string;
  name: string;
  path: string;
  size: number;
  contentType: string;
  uploadedAt: string;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority?: Priority;
  dueTime?: string;
  dueAt?: string;
  reminderEnabled?: boolean;
  description?: string;
  category?: string;
  tags?: string[];
  estimatedMinutes?: number;
  recurrence?: Recurrence;
  recurrenceUntil?: string;
  completedOccurrences?: string[];
  subtasks?: TaskSubtask[];
  dependsOn?: string[];
  notes?: string;
  attachments?: TaskAttachment[];
  goalId?: string;
  milestoneId?: string;
}

export interface CalendarEvent {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  color: 'blue' | 'green' | 'purple' | 'orange';
  category?: string;
  date?: string;
  description?: string;
  location?: string;
  reminderMinutesBefore?: number;
  recurrence?: Recurrence;
  recurrenceUntil?: string;
  source?: 'event' | 'task' | 'habit';
  sourceId?: string;
  completed?: boolean;
}

export type HabitFrequency = 'daily' | 'weekdays' | 'selected-days' | 'weekly';
export type HabitTrackingMethod = 'yes-no' | 'numeric' | 'duration' | 'repetitions';

export interface HabitRecord {
  date: string;
  value: number;
  completed: boolean;
  note?: string;
}

export interface Habit {
  id: string;
  name: string;
  percentage: number;
  color: string;
  streakDays: number;
  completedToday: boolean;
  description?: string;
  category?: string;
  frequency?: HabitFrequency;
  weekdays?: number[];
  startDate?: string;
  targetValue?: number;
  unit?: string;
  trackingMethod?: HabitTrackingMethod;
  reminderTime?: string;
  preferredTime?: string;
  records?: HabitRecord[];
}

export interface GoalMilestone {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  linkedTaskIds?: string[];
}

export interface Goal {
  id: string;
  title: string;
  percentage: number;
  type: 'degree' | 'savings';
  targetDate?: string;
  description?: string;
  category?: string;
  startDate?: string;
  priority?: Priority;
  targetValue?: number;
  targetUnit?: string;
  expectedOutcome?: string;
  milestones?: GoalMilestone[];
}

export interface FinancialTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  currency: string;
  description: string;
  category: string;
  date: string;
  paymentMethod?: string;
  createdAt: string;
}

export interface MonthlyBudget {
  id: string;
  month: string;
  category: string;
  amount: number;
  warningThreshold?: number;
}

export interface SavingsContribution {
  id: string;
  goalId: string;
  amount: number;
  date: string;
  note?: string;
}

export interface FinancialData {
  currency: string;
  currentSavings: string;
  monthGrowth: string;
  income: string;
  expenses: string;
  savings: string;
  chartPoints: { label: string; amount: number }[];
  transactions?: FinancialTransaction[];
  budgets?: MonthlyBudget[];
  contributions?: SavingsContribution[];
  legacySummary?: {
    income: string;
    expenses: string;
    savings: string;
    currentSavings: string;
  };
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

export interface WorkspaceState {
  tasks: Task[];
  events: CalendarEvent[];
  habits: Habit[];
  goals: Goal[];
  finance: FinancialData;
  profile: LifeProfile;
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
