import type { DashboardLayout, DashboardWidgetId, DashboardWidgetPreference, FinancialData, IntelligenceSettings, LifeMode, LifeProfile, PersonalizationSettings } from '../types';

const dashboardWidgets: DashboardWidgetId[] = ['intelligence', 'overview', 'progress', 'tasks', 'calendar', 'habits', 'goals', 'finance', 'notifications', 'notes', 'deadlines', 'weekly-performance', 'quick-actions', 'daily-briefing', 'recommendations'];

function createLayout(id: string, name: string, visible: DashboardWidgetId[]): DashboardLayout {
  const sizes: Partial<Record<DashboardWidgetId, DashboardWidgetPreference['size']>> = {
    intelligence: 'wide', overview: 'large', progress: 'small', tasks: 'medium', calendar: 'medium', habits: 'small', goals: 'small', finance: 'small',
  };
  return {
    id,
    name,
    widgets: dashboardWidgets.map((widget) => ({ id: widget, visible: visible.includes(widget), size: sizes[widget] ?? 'medium' })),
  };
}

const allModules: LifeMode['visibleModules'] = ['Dashboard', 'Tasks', 'Calendar', 'Habits', 'Finance', 'Goals', 'AI Assistant', 'Reports', 'Settings', 'Help & Support'];
const defaultQuickActions: LifeMode['quickActions'] = ['create-task', 'add-event', 'record-expense', 'create-goal', 'record-habit', 'assistant'];

export function createDefaultPersonalization(): PersonalizationSettings {
  const layouts = [
    createLayout('layout-personal', 'My day', ['intelligence', 'overview', 'progress', 'tasks', 'calendar', 'habits', 'goals', 'finance']),
    createLayout('layout-student', 'Study focus', ['intelligence', 'overview', 'progress', 'tasks', 'calendar', 'habits', 'goals', 'deadlines', 'quick-actions']),
    createLayout('layout-work', 'Work focus', ['intelligence', 'overview', 'progress', 'tasks', 'calendar', 'deadlines', 'notifications', 'quick-actions']),
    createLayout('layout-finance', 'Money focus', ['intelligence', 'overview', 'finance', 'goals', 'weekly-performance', 'quick-actions']),
    createLayout('layout-wellbeing', 'Wellbeing', ['intelligence', 'overview', 'habits', 'progress', 'calendar', 'notes', 'quick-actions']),
  ];
  const modes: LifeMode[] = [
    { id: 'mode-personal', name: 'Personal', layoutId: 'layout-personal', visibleModules: allModules, quickActions: defaultQuickActions },
    { id: 'mode-student', name: 'Student', layoutId: 'layout-student', visibleModules: allModules, quickActions: ['create-task', 'add-event', 'record-habit', 'assistant'] },
    { id: 'mode-professional', name: 'Professional', layoutId: 'layout-work', visibleModules: allModules, quickActions: ['create-task', 'add-event', 'assistant', 'record-expense'] },
    { id: 'mode-business', name: 'Business', layoutId: 'layout-work', visibleModules: allModules, quickActions: ['create-task', 'add-event', 'record-expense', 'assistant'] },
    { id: 'mode-fitness', name: 'Fitness', layoutId: 'layout-wellbeing', visibleModules: allModules, quickActions: ['record-habit', 'create-task', 'add-event', 'assistant'] },
    { id: 'mode-finance', name: 'Finance', layoutId: 'layout-finance', visibleModules: allModules, quickActions: ['record-expense', 'create-goal', 'assistant'] },
  ];
  return {
    activeLayoutId: 'layout-personal',
    layouts,
    theme: { mode: 'dark', accentColor: '#3bd4f5', background: 'image', density: 'comfortable', textSize: 'normal', animations: true, highContrast: false },
    general: {
      language: 'en', timeZone: 'Africa/Nairobi', dateFormat: 'en-KE', timeFormat: '24h', firstDayOfWeek: 1,
      landingPage: 'Dashboard', navigationStyle: 'expanded', defaultCalendarView: 'month', defaultEventDuration: 60,
      workingDays: [1, 2, 3, 4, 5], workingStart: '09:00', workingEnd: '17:00',
      dailyTaskLimit: 5, reminderIntervalMinutes: 30, focusMinutes: 25, breakMinutes: 5,
      priorityManagement: 'manual', weeklyPlanningDay: 0,
    },
    modes,
    activeModeId: 'mode-personal',
    workflows: [],
    notes: [],
    interactionCounts: {},
    dismissedSuggestions: [],
  };
}

export function createEmptyProfile(): LifeProfile {
  return {
    ageRange: '',
    role: '',
    primaryGoal: '',
    biggestChallenge: '',
    dailyRhythm: '',
    supportAreas: [],
    preferredCheckIn: '',
    onboardingComplete: false,
  };
}

export function createEmptyFinance(): FinancialData {
  return {
    currency: 'KSh',
    currentSavings: '0',
    monthGrowth: '',
    income: '0',
    expenses: '0',
    savings: '0',
    chartPoints: [],
    transactions: [],
    budgets: [],
    contributions: [],
  };
}

export function createDefaultIntelligenceSettings(): IntelligenceSettings {
  return {
    aiEnabled: true,
    browserNotifications: false,
    popupNotifications: true,
    alarmSound: 'lifeos',
    alarms: [],
    notificationFrequency: 'immediate',
    notificationCategories: { tasks: true, calendar: true, habits: true, finance: true, goals: true, briefing: true },
    automationRules: [
      { id: 'deadline-reminders', enabled: false },
      { id: 'daily-briefing', enabled: false },
      { id: 'habit-checkin', enabled: false },
      { id: 'budget-alerts', enabled: false },
      { id: 'goal-progress', enabled: false },
      { id: 'monthly-financial-summary', enabled: false },
    ],
    activityEvents: [],
    notifications: [],
    automationHistory: [],
  };
}

export function createEmptyWorkspaceState(profile: LifeProfile = createEmptyProfile()) {
  return {
    tasks: [],
    events: [],
    habits: [],
    goals: [],
    finance: createEmptyFinance(),
    profile,
    intelligence: createDefaultIntelligenceSettings(),
    personalization: createDefaultPersonalization(),
  };
}
