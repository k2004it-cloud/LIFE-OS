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

export type AutomationKind = 'deadline-reminders' | 'daily-briefing' | 'habit-checkin' | 'budget-alerts' | 'goal-progress' | 'monthly-financial-summary';
export type NotificationCategory = 'tasks' | 'calendar' | 'habits' | 'finance' | 'goals' | 'briefing';

export interface ActivityEvent {
  id: string;
  entityType: 'task';
  entityId: string;
  entityTitle: string;
  action: 'completed' | 'reopened' | 'rescheduled';
  previousDueAt?: string;
  newDueAt?: string;
  occurredAt: string;
}

export interface LifeNotification {
  id: string;
  sourceKey: string;
  category: NotificationCategory;
  title: string;
  description: string;
  createdAt: string;
  readAt?: string;
}

export interface AutomationRule {
  id: AutomationKind;
  enabled: boolean;
}

export interface AutomationExecution {
  id: string;
  ruleId: AutomationKind;
  sourceKey: string;
  executedAt: string;
  result: 'notification-created' | 'skipped';
}

export interface InAppAlarm {
  id: string;
  label: string;
  time: string;
  weekdays: number[];
  enabled: boolean;
  lastTriggeredDate?: string;
  snoozedUntil?: string;
}

export interface IntelligenceSettings {
  aiEnabled: boolean;
  browserNotifications: boolean;
  popupNotifications: boolean;
  alarmSound: 'lifeos' | 'gentle' | 'digital' | 'device' | 'silent';
  alarms: InAppAlarm[];
  notificationFrequency: 'immediate' | 'daily-digest';
  notificationCategories: Record<NotificationCategory, boolean>;
  automationRules: AutomationRule[];
  activityEvents: ActivityEvent[];
  notifications: LifeNotification[];
  automationHistory: AutomationExecution[];
}

export type DashboardWidgetId = 'intelligence' | 'overview' | 'progress' | 'tasks' | 'calendar' | 'habits' | 'goals' | 'finance' | 'notifications' | 'notes' | 'deadlines' | 'weekly-performance' | 'quick-actions' | 'daily-briefing' | 'recommendations';
export type DashboardWidgetSize = 'small' | 'medium' | 'large' | 'wide';
export type QuickActionId = 'create-task' | 'add-event' | 'record-expense' | 'create-goal' | 'record-habit' | 'assistant' | 'add-note';

export interface DashboardWidgetPreference {
  id: DashboardWidgetId;
  visible: boolean;
  size: DashboardWidgetSize;
}

export interface DashboardLayout {
  id: string;
  name: string;
  widgets: DashboardWidgetPreference[];
}

export interface ThemePreferences {
  mode: 'dark' | 'light' | 'system';
  accentColor: string;
  background: 'image' | 'gradient' | 'plain';
  density: 'comfortable' | 'compact';
  textSize: 'normal' | 'large';
  animations: boolean;
  highContrast: boolean;
}

export interface GeneralPreferences {
  language: 'en';
  timeZone: string;
  dateFormat: 'en-KE' | 'en-US' | 'iso';
  timeFormat: '12h' | '24h';
  firstDayOfWeek: number;
  landingPage: NavItem;
  navigationStyle: 'expanded' | 'compact';
  defaultCalendarView: 'month' | 'week' | 'day';
  defaultEventDuration: number;
  workingDays: number[];
  workingStart: string;
  workingEnd: string;
  dailyTaskLimit: number;
  reminderIntervalMinutes: number;
  focusMinutes: number;
  breakMinutes: number;
  priorityManagement: 'manual' | 'deadline-first' | 'priority-first';
  weeklyPlanningDay: number;
}

export interface WorkflowStep {
  id: string;
  title: string;
  destination: NavItem;
}

export interface PersonalWorkflow {
  id: string;
  name: string;
  description: string;
  schedule: 'manual' | 'daily' | 'weekly';
  scheduledTime: string;
  scheduledDay: number;
  enabled: boolean;
  steps: WorkflowStep[];
  completedDates: string[];
  progressDate?: string;
  completedStepIds: string[];
  lastPromptedDate?: string;
}

export interface PersonalNote {
  id: string;
  text: string;
  updatedAt: string;
}

export interface LifeMode {
  id: string;
  name: string;
  layoutId: string;
  visibleModules: NavItem[];
  quickActions: QuickActionId[];
}

export interface PersonalizationSettings {
  activeLayoutId: string;
  layouts: DashboardLayout[];
  theme: ThemePreferences;
  general: GeneralPreferences;
  modes: LifeMode[];
  activeModeId: string;
  workflows: PersonalWorkflow[];
  notes: PersonalNote[];
  interactionCounts: Partial<Record<NavItem, number>>;
  dismissedSuggestions: string[];
}

export interface WorkspaceState {
  tasks: Task[];
  events: CalendarEvent[];
  habits: Habit[];
  goals: Goal[];
  finance: FinancialData;
  profile: LifeProfile;
  intelligence: IntelligenceSettings;
  personalization: PersonalizationSettings;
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
