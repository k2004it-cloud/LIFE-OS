import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Accessibility,
  AlarmClock,
  Bell,
  ChevronRight,
  CircleHelp,
  Clock3,
  DatabaseBackup,
  Palette,
  Shield,
  Smartphone,
  SlidersHorizontal,
  UserRound,
  BrainCircuit,
  CalendarPlus,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Flame,
  Goal,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { CalendarEvent, DashboardWidgetId, DashboardWidgetSize, FinancialData, Goal as LifeGoal, Habit, IntelligenceSettings, LifeMode, LifeProfile, NavItem, PersonalizationSettings, QuickActionId, Task } from '../types';
import { LifeOSLogo } from './LifeOSLogo';
import { formatKenyaDate, formatKenyaTime, getKenyaDateKey, getKenyaGreeting, getKenyaTimeParts } from '../kenyaTime';
import { getFirstName, getInitials } from '../userDisplay';
import { getDailyProgress, getPriorityTasks } from '../dashboardMetrics';
import { getCalendarItemsOnDate, getFinanceSummary, getGoalProgress, getHabitAnalytics, getTaskSummary, isTaskCompletedOnDate } from '../data/moduleMetrics';
import { buildLifeInsights } from '../data/intelligence';
import { PersonalizationCenter } from './PersonalizationCenter';
import { getWebPushKey, saveWebPushSubscription, schedulePushTest } from '../api';
import type { WorkspaceState } from '../types';

type CalendarView = 'month' | 'week' | 'day';
type SettingsCategory = 'Account & Profile' | 'Notifications & Alerts' | 'Alarms & Reminders' | 'Time & Scheduling' | 'Appearance & Display' | 'Personalisation' | 'Privacy & Security' | 'Data & Backup' | 'AI & Intelligence' | 'Devices & Integrations' | 'Accessibility' | 'About & Support';

const settingsCategories: Array<{ title: SettingsCategory; description: string; icon: typeof UserRound }> = [
  { title: 'Account & Profile', description: 'Personal information and account security.', icon: UserRound },
  { title: 'Notifications & Alerts', description: 'Push notifications, reminders and alerts.', icon: Bell },
  { title: 'Alarms & Reminders', description: 'Daily alarms and recurring reminders.', icon: AlarmClock },
  { title: 'Time & Scheduling', description: 'Timezone, calendar and working hours.', icon: Clock3 },
  { title: 'Appearance & Display', description: 'Themes, colours and display preferences.', icon: Palette },
  { title: 'Personalisation', description: 'Dashboard, preferences and default behaviour.', icon: SlidersHorizontal },
  { title: 'Privacy & Security', description: 'Permissions, sessions and data control.', icon: Shield },
  { title: 'Data & Backup', description: 'Synchronisation, export and recovery.', icon: DatabaseBackup },
  { title: 'AI & Intelligence', description: 'AI permissions and personalisation.', icon: BrainCircuit },
  { title: 'Devices & Integrations', description: 'Connected devices and notification setup.', icon: Smartphone },
  { title: 'Accessibility', description: 'Text size, motion and display options.', icon: Accessibility },
  { title: 'About & Support', description: 'LifeOS information and help.', icon: CircleHelp },
];

interface ReferenceDashboardProps {
  currentTab: NavItem;
  tasks: Task[];
  events: CalendarEvent[];
  habits: Habit[];
  goals: LifeGoal[];
  finance: FinancialData;
  notificationCount: number;
  onSelectTab: (tab: NavItem) => void;
  onToggleTask: (taskId: string) => void;
  onToggleHabitToday: (habitId: string) => void;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onOpenAssistant: () => void;
  onOpenProfile: () => void;
  onOpenPremium: () => void;
  onOpenTasks: () => void;
  onOpenCalendar: () => void;
  onOpenHabits: () => void;
  onOpenFinance: () => void;
  onOpenGoals: () => void;
  profile: LifeProfile;
  userName: string;
  userEmail: string;
  onRequestPasswordReset: (email: string) => Promise<void>;
  onUpdateProfile: (profile: LifeProfile) => void;
  intelligence: IntelligenceSettings;
  onUpdateIntelligence: (settings: IntelligenceSettings) => void;
  onPreviewAlarmSound: () => void;
  deviceSoundName: string;
  deviceSoundError: string;
  onSelectDeviceSound: (file: File | null) => void;
  personalization: PersonalizationSettings;
  onUpdatePersonalization: (settings: PersonalizationSettings) => void;
  onExportWorkspace: () => void;
  onClearOfflineCopy: () => void;
  onDeleteAccount: () => Promise<void>;
  isDashboardLoading: boolean;
  isOnline: boolean;
  syncStatus: 'offline' | 'offline-pending' | 'syncing' | 'pending' | 'saved' | 'conflict';
  onSaveSettings: (overrides?: Partial<WorkspaceState>) => Promise<void>;
}

const navigationGroups: { label: string; items: { name: NavItem; icon: typeof LayoutDashboard }[] }[] = [
  { label: 'Overview', items: [{ name: 'Dashboard', icon: LayoutDashboard }] },
  { label: 'Plan', items: [{ name: 'Tasks', icon: ListChecks }, { name: 'Calendar', icon: CalendarDays }, { name: 'Goals', icon: Target }] },
  { label: 'Organise', items: [{ name: 'Habits', icon: Flame }, { name: 'Finance', icon: Wallet }] },
  { label: 'Intelligence', items: [{ name: 'AI Assistant', icon: BrainCircuit }, { name: 'Reports', icon: BarChart3 }] },
  { label: 'System', items: [{ name: 'Settings', icon: Settings2 }, { name: 'Help & Support', icon: HelpCircle }] },
];

function getDateFromKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

function shiftCalendarDate(dateKey: string, amount: number, view: CalendarView): string {
  const date = getDateFromKey(dateKey);
  if (view === 'month') {
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + amount);
  } else {
    date.setUTCDate(date.getUTCDate() + amount * (view === 'week' ? 7 : 1));
  }
  return date.toISOString().slice(0, 10);
}

function getWeekDateKeys(dateKey: string): string[] {
  const first = getDateFromKey(dateKey);
  first.setUTCDate(first.getUTCDate() - first.getUTCDay());
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(first);
    day.setUTCDate(first.getUTCDate() + index);
    return day.toISOString().slice(0, 10);
  });
}

function getCalendarDays(date: Date, firstDayOfWeek = 0): Array<number | null> {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const firstDay = (new Date(Date.UTC(year, month, 1)).getUTCDay() - firstDayOfWeek + 7) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const totalDays = firstDay + daysInMonth;
  const visibleDays = Math.ceil(totalDays / 7) * 7;
  return Array.from({ length: visibleDays }, (_, index) => {
    const day = index - firstDay + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });
}

function getEventDays(events: CalendarEvent[], tasks: Task[], habits: Habit[], year: number, month: number): Set<number> {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return new Set(Array.from({ length: daysInMonth }, (_, index) => index + 1).filter((day) => {
    const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return getCalendarItemsOnDate(events, tasks, habits, dateKey).length > 0;
  }));
}

function getEventsOnDate(events: CalendarEvent[], tasks: Task[], habits: Habit[], dateKey: string): CalendarEvent[] {
  return getCalendarItemsOnDate(events, tasks, habits, dateKey);
}

function getTaskDeadlineLabel(task: Task, now: Date): string {
  if (!task.dueAt) return task.priority === 'Urgent' ? 'Urgent priority' : task.priority === 'High' ? 'High priority' : 'No deadline';
  const dueDate = new Date(task.dueAt);
  if (!Number.isFinite(dueDate.getTime())) return 'No deadline';
  if (dueDate.getTime() < now.getTime()) return 'Overdue';
  if (getKenyaDateKey(dueDate) === getKenyaDateKey(now)) {
    return `Today · ${formatKenyaTime(dueDate)}`;
  }
  return `Due ${formatKenyaDate(dueDate)}`;
}

function getFinanceChart(points: FinancialData['chartPoints'], width: number, height: number) {
  if (!points.length) return null;
  const padding = 4;
  const values = points.map((point) => point.amount);
  const minimum = Math.min(0, ...values);
  const maximum = Math.max(...values);
  const range = maximum - minimum || 1;
  const coordinates = points.map((point, index) => ({
    x: points.length === 1 ? width / 2 : padding + index * (width - padding * 2) / (points.length - 1),
    y: height - padding - ((point.amount - minimum) / range) * (height - padding * 2),
  }));
  const linePath = coordinates.map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];
  return {
    linePath,
    areaPath: `${linePath} L${last.x} ${height - padding} L${first.x} ${height - padding} Z`,
    last,
  };
}

function hasFinanceData(finance: FinancialData): boolean {
  const summary = getFinanceSummary(finance);
  return finance.chartPoints.length > 0
    || Boolean(finance.transactions?.length || finance.budgets?.length || finance.contributions?.length)
    || summary.income !== 0
    || summary.expenses !== 0
    || summary.savings !== 0
    || summary.currentBalance !== 0;
}

function Panel({
  title,
  className = '',
  action,
  children,
  visible = true,
  widgetSize,
  style,
}: {
  title: string;
  className?: string;
  action?: ReactNode;
  children: ReactNode;
  visible?: boolean;
  widgetSize?: DashboardWidgetSize;
  style?: CSSProperties;
}) {
  if (!visible) return null;
  return (
    <section className={`dashboard-panel ${className}${widgetSize ? ` widget-size-${widgetSize}` : ''}`} style={style}>
      <div className="panel-heading">
        <h2>{title}</h2>
        {action}
      </div>
      <div className="panel-content">{children}</div>
    </section>
  );
}

function CalendarDateSelector({
  dateKey,
  view,
  events,
  tasks,
  habits,
  todayKey,
  firstDayOfWeek,
  timeZone,
  onSelectDate,
  onOpenTasks,
  onOpenHabits,
}: {
  dateKey: string;
  view: CalendarView;
  events: CalendarEvent[];
  tasks: Task[];
  habits: Habit[];
  todayKey: string;
  firstDayOfWeek: number;
  timeZone: string;
  onSelectDate: (dateKey: string) => void;
  onOpenTasks: () => void;
  onOpenHabits: () => void;
}) {
  const date = getDateFromKey(dateKey);
  const { year, month } = getKenyaTimeParts(date);
  const days = getCalendarDays(date, firstDayOfWeek);
  const eventDays = getEventDays(events, tasks, habits, year, month);

  if (view === 'day') {
    const dayEvents = getEventsOnDate(events, tasks, habits, dateKey);
    return (
      <div className="calendar-day-summary">
        <CalendarDays size={22} aria-hidden="true" />
        <strong>{formatKenyaDate(date)}</strong>
        <span>{dayEvents.length ? `${dayEvents.length} event${dayEvents.length === 1 ? '' : 's'} scheduled` : 'No events scheduled'}</span>
      </div>
    );
  }

  if (view === 'week') {
    return (
      <div className="calendar-week-grid">
        {[...getWeekDateKeys(dateKey)].sort((a, b) => {
          const dayA = getDateFromKey(a).getUTCDay(); const dayB = getDateFromKey(b).getUTCDay();
          return (dayA - firstDayOfWeek + 7) % 7 - (dayB - firstDayOfWeek + 7) % 7;
        }).map((dayKey) => {
          const dayDate = getDateFromKey(dayKey);
          const dayEvents = getEventsOnDate(events, tasks, habits, dayKey);
          const selected = dayKey === dateKey;
          return (
            <button
              type="button"
              key={dayKey}
              className={selected ? 'selected' : dayKey === todayKey ? 'today' : ''}
              aria-pressed={selected}
              onClick={() => onSelectDate(dayKey)}
            >
              <span>{new Intl.DateTimeFormat('en-KE', { timeZone, weekday: 'short' }).format(dayDate)}</span>
              <strong>{dayDate.getUTCDate()}</strong>
              <small>{dayEvents.length ? `${dayEvents.length} event${dayEvents.length === 1 ? '' : 's'}` : 'No events'}</small>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="month-grid">
        {[...Array(7)].map((_, index) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][(firstDayOfWeek + index) % 7]).map((day) => <span className="weekday" key={day}>{day}</span>)}
      {days.map((day, index) => {
        if (!day) return <span className="calendar-empty-day" key={`empty-${index}`} aria-hidden="true" />;
        const dayKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        return (
          <button
            type="button"
            key={dayKey}
            className={`${dayKey === todayKey ? 'today' : ''} ${dayKey === dateKey ? 'selected' : ''} ${eventDays.has(day) ? 'has-event' : ''}`}
            aria-pressed={dayKey === dateKey}
            aria-label={`${formatKenyaDate(getDateFromKey(dayKey))}${eventDays.has(day) ? ', has events' : ''}`}
            onClick={() => onSelectDate(dayKey)}
          >
            {day}
          </button>
        );
      })}
    </div>
  );
}

function SelectedPage({
  currentTab,
  tasks,
  events,
  habits,
  goals,
  finance,
  onSelectTab,
  onToggleTask,
  onToggleHabitToday,
  onOpenTasks,
  onOpenCalendar,
  onOpenHabits,
  onOpenFinance,
  onOpenGoals,
  onOpenAssistant,
  profile,
  onUpdateProfile,
  intelligence,
  onUpdateIntelligence,
  onPreviewAlarmSound,
  deviceSoundName,
  deviceSoundError,
  onSelectDeviceSound,
  personalization,
  onUpdatePersonalization,
  onExportWorkspace,
  onClearOfflineCopy,
  onDeleteAccount,
  onSaveSettings,
  userEmail,
  onRequestPasswordReset,
  now,
  calendarDateKey,
  calendarView,
  onShiftCalendar,
  onSelectCalendarView,
  onSelectCalendarDate,
}: Omit<ReferenceDashboardProps, 'isDashboardLoading' | 'isOnline' | 'syncStatus'> & {
  now: Date;
  calendarDateKey: string;
  calendarView: CalendarView;
  onShiftCalendar: (amount: number) => void;
  onSelectCalendarView: (view: CalendarView) => void;
  onSelectCalendarDate: (dateKey: string) => void;
}) {
  const [alarmLabel, setAlarmLabel] = useState('Alarm');
  const [alarmTime, setAlarmTime] = useState('07:00');
  const [alarmDays, setAlarmDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [notificationFeedback, setNotificationFeedback] = useState('');
  const [pushBusy, setPushBusy] = useState(false);
  const [accountActionBusy, setAccountActionBusy] = useState(false);
  const [accountActionFeedback, setAccountActionFeedback] = useState('');
  const [profileDraft, setProfileDraft] = useState<LifeProfile>(profile);
  const [profileExpanded, setProfileExpanded] = useState(!profile.onboardingComplete);
  const [profileSaveMessage, setProfileSaveMessage] = useState('');
  const [activeSettingsCategory, setActiveSettingsCategory] = useState<SettingsCategory | null>(null);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSaveMessage, setSettingsSaveMessage] = useState('');
  const [personalizationDirty, setPersonalizationDirty] = useState(false);
  const isNotificationCategory = activeSettingsCategory === 'Notifications & Alerts';
  const isAlarmCategory = activeSettingsCategory === 'Alarms & Reminders';
  const isAiCategory = activeSettingsCategory === 'AI & Intelligence';
  const isDeviceCategory = activeSettingsCategory === 'Devices & Integrations';
  const updateSettingsIntelligence = (value: IntelligenceSettings) => { setSettingsDirty(true); setSettingsSaveMessage(''); onUpdateIntelligence(value); };
  const categoryDetails = settingsCategories.find((item) => item.title === activeSettingsCategory);
  const leaveSettingsCategory = () => {
    const hasUnsaved = settingsDirty || profileIsDirty || personalizationDirty;
    if (hasUnsaved && !window.confirm('You have unsaved changes in this category. Leave anyway? Any draft changes that have not been saved may be discarded.')) return;
    if (profileIsDirty) setProfileDraft(profile);
    setActiveSettingsCategory(null);
    setSettingsDirty(false);
    setPersonalizationDirty(false);
    setSettingsSaveMessage('');
  };
  const saveSettingsCategory = async () => {
    setSettingsSaving(true);
    setSettingsSaveMessage('Saving changes…');
    try {
      const profileOverride = activeSettingsCategory === 'Account & Profile' && profileIsDirty
        ? { ...profileDraft, onboardingComplete: true }
        : undefined;
      if (profileOverride) {
        onUpdateProfile(profileOverride);
        setProfileDraft(profileOverride);
      }
      await onSaveSettings(profileOverride ? { profile: profileOverride } : undefined);
      setSettingsDirty(false);
      setSettingsSaveMessage('Changes saved to your LifeOS workspace.');
    } catch (error) {
      setSettingsSaveMessage(error instanceof Error ? error.message : 'LifeOS could not save these changes. Try again.');
    } finally { setSettingsSaving(false); }
  };

  const enableWebPush = async () => {
    setPushBusy(true);
    setNotificationFeedback('');
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) throw new Error('Push notifications are not supported by this browser.');
      if (!window.isSecureContext) throw new Error('Push notifications need HTTPS.');
      const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Notification permission was not granted. Check this site’s browser settings.');
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        const keyResponse = await getWebPushKey();
        const padding = '='.repeat((4 - keyResponse.length % 4) % 4);
        const raw = atob((keyResponse + padding).replace(/-/g, '+').replace(/_/g, '/'));
        const key = Uint8Array.from(raw, (character) => character.charCodeAt(0));
        subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      }
      await saveWebPushSubscription(subscription);
      setNotificationFeedback('Push is enabled for this browser. Use the scheduled test below to check delivery.');
    } catch (error) {
      setNotificationFeedback(error instanceof Error ? error.message : 'Could not enable push on this browser.');
    } finally { setPushBusy(false); }
  };

  const sendScheduledPushTest = async () => {
    setPushBusy(true);
    try {
      const scheduledFor = await schedulePushTest();
      setNotificationFeedback(`Test reminder queued for ${new Date(scheduledFor).toLocaleTimeString()}. Keep this browser registered; delivery depends on the configured server scheduler.`);
    } catch (error) {
      setNotificationFeedback(error instanceof Error ? error.message : 'Could not queue the test reminder.');
    } finally { setPushBusy(false); }
  };
  const profileIsDirty = JSON.stringify(profileDraft) !== JSON.stringify(profile);
  useEffect(() => setProfileDraft(profile), [profile]);
  const updateProfileDraft = (update: Partial<LifeProfile>) => {
    setProfileDraft((previous) => ({ ...previous, ...update }));
    setProfileSaveMessage('');
    setSettingsSaveMessage('');
  };
  const calendarDate = getDateFromKey(calendarDateKey);
  const { year, month } = getKenyaTimeParts(calendarDate);
  const monthName = new Intl.DateTimeFormat('en-KE', { timeZone: personalization.general.timeZone, month: 'long' }).format(calendarDate);
  const financeHasData = hasFinanceData(finance);
  const financeSummary = getFinanceSummary(finance);
  const financeChart = getFinanceChart(financeSummary.chartPoints, 600, 170);
  const selectedDateEvents = getEventsOnDate(events, tasks, habits, calendarDateKey);
  const habitAnalytics = new Map(habits.map((habit) => [habit.id, getHabitAnalytics(habit, now)]));
  const taskSummary = getTaskSummary(tasks, now);
  const title = currentTab === 'AI Assistant' ? 'AI Assistant' : currentTab;

  return (
    <div className="selected-page">
      <header className="selected-page-heading">
        <div>
          <span className="page-breadcrumb">LIFEOS / {title.toUpperCase()}</span>
          <h1>{title}</h1>
          <p>
            {currentTab === 'Tasks' && 'Plan your day and keep your priorities moving.'}
            {currentTab === 'Calendar' && 'See your schedule and upcoming events at a glance.'}
            {currentTab === 'Habits' && 'Build consistent routines and keep your streaks alive.'}
            {currentTab === 'Finance' && 'Understand your spending, income, and savings.'}
            {currentTab === 'Goals' && 'Track your milestones and celebrate your progress.'}
            {currentTab === 'Reports' && 'Your productivity trends and personal insights.'}
            {currentTab === 'Settings' && 'Make LifeOS work the way you do.'}
            {currentTab === 'AI Assistant' && 'Your personal AI for planning, decisions, and momentum.'}
            {currentTab === 'Help & Support' && 'Find guidance and get help with your LifeOS workspace.'}
          </p>
        </div>
        {currentTab === 'Tasks' && <button className="panel-action" onClick={onOpenTasks}><Plus size={14} /> New Task</button>}
        {currentTab === 'Calendar' && <button className="panel-action" onClick={onOpenCalendar}><Plus size={14} /> Add Event</button>}
        {currentTab === 'Habits' && <button className="panel-action" onClick={onOpenHabits}><Plus size={14} /> Add Habit</button>}
        {currentTab === 'Finance' && <button className="panel-action" onClick={onOpenFinance}>View details <ArrowRight size={13} /></button>}
        {currentTab === 'Goals' && <button className="panel-action" onClick={onOpenGoals}>Edit goals <Target size={13} /></button>}
        {currentTab === 'AI Assistant' && <button className="panel-action" onClick={onOpenAssistant}><Sparkles size={14} /> Open assistant</button>}
      </header>

      {currentTab === 'Dashboard' && !profile.onboardingComplete && <section className="first-run-card" aria-labelledby="first-run-title">
        <span className="setup-guide-step">A few optional steps</span><h2 id="first-run-title">Make LifeOS fit your day</h2><p>Choose your role, set up reminders, and make the dashboard easier to use. You can skip any step and change these choices later.</p><button type="button" onClick={() => onSelectTab('Settings')}>Start setup <ArrowRight size={15} /></button>
      </section>}

      {currentTab === 'Tasks' && (
        <>
          <div className="page-summary">
            <div><small>Total tasks</small><strong>{taskSummary.total}</strong></div>
            <div><small>Completed today</small><strong>{taskSummary.completed}</strong></div>
            <div><small>Overdue</small><strong>{taskSummary.overdue}</strong></div>
            <div><small>Due today</small><strong>{taskSummary.dueToday}</strong></div>
          </div>
          <Panel title="Your task list" className="page-wide-panel">
            <div className="page-task-list">
            {tasks.length ? tasks.map((task) => (
                <div className={`task-row ${isTaskCompletedOnDate(task, getKenyaDateKey(now)) ? 'is-complete' : ''}`} key={task.id}>
                  <button className={`task-check ${isTaskCompletedOnDate(task, getKenyaDateKey(now)) ? 'checked' : ''}`} onClick={() => onToggleTask(task.id)} aria-label={`${isTaskCompletedOnDate(task, getKenyaDateKey(now)) ? 'Mark incomplete' : 'Complete'} ${task.title}`}>
                    {isTaskCompletedOnDate(task, getKenyaDateKey(now)) && <Check size={11} />}
                  </button>
                  <button className="task-name" onClick={onOpenTasks}>{task.title}</button>
                  <span className={`priority-tag priority-${(task.priority || 'Normal').toLowerCase()}`}>{task.priority || 'Today'}</span>
                  {task.dueAt && <span className="task-reminder">{formatKenyaDate(new Date(task.dueAt))}</span>}
                  {task.subtasks?.length ? <span className="task-reminder">{task.subtasks.filter((subtask) => subtask.completed).length}/{task.subtasks.length} subtasks</span> : null}
                  {task.reminderEnabled && task.dueAt && (
                  <span className="task-reminder" title={`${formatKenyaDate(new Date(task.dueAt))} ${formatKenyaTime(new Date(task.dueAt))}`}>
                      <Bell size={11} />
                    {formatKenyaTime(new Date(task.dueAt))}
                    </span>
                  )}
                </div>
            )) : <p className="empty-state">No tasks yet. Create your first task to see it here.</p>}
            </div>
          </Panel>
        </>
      )}

      {currentTab === 'Calendar' && (
        <>
          <Panel title="Your schedule" className="page-calendar-panel">
            <div className="calendar-toolbar">
              <div className="calendar-period-controls">
                <button type="button" onClick={() => onShiftCalendar(-1)} aria-label={`Previous ${calendarView}`}><ChevronLeft size={16} /></button>
                <span className="month-label">{calendarView === 'month' ? `${monthName} ${calendarDate.getUTCFullYear()}` : formatKenyaDate(calendarDate)}</span>
                <button type="button" onClick={() => onShiftCalendar(1)} aria-label={`Next ${calendarView}`}><ChevronRight size={16} /></button>
              </div>
              <div className="calendar-view-switch" role="group" aria-label="Calendar view">
                {(['month', 'week', 'day'] as const).map((view) => (
                  <button type="button" key={view} className={calendarView === view ? 'chosen' : ''} aria-pressed={calendarView === view} onClick={() => onSelectCalendarView(view)}>
                    {view[0].toUpperCase() + view.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          <CalendarDateSelector dateKey={calendarDateKey} view={calendarView} events={events} tasks={tasks} habits={habits} todayKey={getKenyaDateKey(now)} firstDayOfWeek={personalization.general.firstDayOfWeek} timeZone={personalization.general.timeZone} onSelectDate={onSelectCalendarDate} onOpenTasks={onOpenTasks} onOpenHabits={onOpenHabits} />
          </Panel>
          <Panel title={`Schedule for ${formatKenyaDate(calendarDate)}`} className="page-side-panel">
            <div className="page-event-list">
              {selectedDateEvents.length ? selectedDateEvents.map((event) => (
                <button className={`agenda-event event-${event.color}`} key={event.id} onClick={event.source === 'task' ? onOpenTasks : event.source === 'habit' ? onOpenHabits : onOpenCalendar}>
                  <span className="agenda-icon"><CalendarDays size={15} /></span>
                  <span><b>{event.startTime} – {event.endTime}</b><small>{event.title}</small></span>
                </button>
              )) : <p className="empty-state">No events on this date. Add one to plan your schedule.</p>}
            </div>
          </Panel>
        </>
      )}

      {currentTab === 'Habits' && (
        <Panel title="Your habit tracker" className="page-wide-panel">
          <div className="page-habits-grid">
            {habits.length ? habits.map((habit, index) => (
              <button className="page-habit-card" key={habit.id} onClick={() => onToggleHabitToday(habit.id)} aria-pressed={habitAnalytics.get(habit.id)?.completedToday}>
                <span className="ring" style={{ background: `conic-gradient(${['#00e7bd', '#ffbd35', '#ff7b37', '#a16bff'][index % 4]} ${habitAnalytics.get(habit.id)?.weeklyConsistency ?? habit.percentage}%, #1b2948 ${habitAnalytics.get(habit.id)?.weeklyConsistency ?? habit.percentage}% 100%)` }}><span>{habitAnalytics.get(habit.id)?.weeklyConsistency ?? habit.percentage}%</span></span>
                <b>{habit.name}</b><small>{habitAnalytics.get(habit.id)?.currentStreak ?? 0} day streak · {habitAnalytics.get(habit.id)?.completedToday ? 'Done today' : 'Mark today complete'}</small>
                <span className="goal-track"><i style={{ width: `${habitAnalytics.get(habit.id)?.weeklyConsistency ?? habit.percentage}%` }} /></span>
              </button>
            )) : <p className="empty-state">No habits yet. Add a habit to start tracking your routine.</p>}
          </div>
        </Panel>
      )}

      {currentTab === 'Finance' && (
        <>
          <div className="page-summary">
            <div><small>Total income</small><strong>{finance.currency} {financeSummary.income.toLocaleString()}</strong></div>
            <div><small>Expenses</small><strong>{finance.currency} {financeSummary.expenses.toLocaleString()}</strong></div>
            <div><small>Savings</small><strong>{finance.currency} {financeSummary.savings.toLocaleString()}</strong></div>
          </div>
          <Panel title="Financial overview" className="page-wide-panel">
            <div className="page-finance">
              <div><small>Current balance</small><strong>{finance.currency} {financeSummary.currentBalance.toLocaleString()}</strong><span>{financeHasData ? `${financeSummary.monthlyIncome.toLocaleString()} income · ${financeSummary.monthlyExpenses.toLocaleString()} expenses this month` : 'No financial activity yet'}</span></div>
              <div className="page-finance-chart">
                {financeChart ? (
                  <svg viewBox="0 0 600 170" role="img" aria-label="Savings trend">
                    <path className="chart-area" d={financeChart.areaPath} />
                    <path className="chart-line" d={financeChart.linePath} />
                    <circle cx={financeChart.last.x} cy={financeChart.last.y} r="5" />
                  </svg>
                ) : <p className="empty-state">A trend chart will appear after you add financial data.</p>}
              </div>
            </div>
          </Panel>
        </>
      )}

      {currentTab === 'Goals' && (
        <Panel title="Goals in progress" className="page-wide-panel">
          <div className="page-goals-grid">
            {goals.map((goal, index) => (
              <article className={`page-goal-card goal-tone-${index}`} key={goal.id}>
                <span className="goals-callout-icon"><Target size={25} /></span>
                <b>{goal.title}</b><strong>{getGoalProgress(goal, finance.contributions)}% complete</strong>
                <span className="goal-track"><i style={{ width: `${getGoalProgress(goal, finance.contributions)}%` }} /></span>
                <small>Keep going — your next milestone is in reach.</small>
              </article>
            ))}
            <button className="page-add-goal" onClick={onOpenGoals}><Plus size={21} /><b>Create a new goal</b><small>Turn an ambition into your next achievement.</small></button>
          </div>
        </Panel>
      )}

      {currentTab === 'Reports' && (
        <>
          <div className="page-summary">
            <div><small>Tasks completed (7 days)</small><strong>{intelligence.activityEvents.filter((item) => item.action === 'completed' && Date.now() - Date.parse(item.occurredAt) <= 7 * 86_400_000).length}</strong></div>
            <div><small>Habit consistency</small><strong>{habits.length ? `${Math.round(habits.reduce((sum, habit) => sum + habit.percentage, 0) / habits.length)}%` : '—'}</strong></div>
            <div><small>Active goals</small><strong>{goals.length}</strong></div>
          </div>
          <Panel title="Progress history" className="page-wide-panel">
            {intelligence.activityEvents.length ? <div className="automation-history-list">{[...intelligence.activityEvents].reverse().slice(0, 12).map((item) => <div className="automation-history-row" key={item.id}><span>{item.action === 'completed' ? 'Completed' : item.action === 'rescheduled' ? 'Rescheduled' : 'Reopened'}</span><strong>{item.entityTitle}</strong><time>{new Date(item.occurredAt).toLocaleString()}</time></div>)}</div> : <p className="empty-state">Task completion and reschedule history will appear here as you update your plan.</p>}
          </Panel>
        </>
      )}

      {currentTab === 'Settings' && !activeSettingsCategory && (
        <Panel title="Settings" className="page-wide-panel">
          <p className="settings-search-hint">Choose a category to manage your LifeOS workspace. Your saved preferences sync with your account.</p>
          <div className="settings-category-grid">
            {settingsCategories.map(({ title, description, icon: Icon }) => <button type="button" className="settings-category-card" key={title} onClick={() => { setActiveSettingsCategory(title); setSettingsSaveMessage(''); setSettingsDirty(false); }}>
              <span className="settings-category-icon"><Icon size={20} aria-hidden="true" /></span><span className="settings-category-copy"><strong>{title}</strong><small>{description}</small></span><ChevronRight size={18} aria-hidden="true" />
            </button>)}
          </div>
        </Panel>
      )}
      {currentTab === 'Settings' && activeSettingsCategory && categoryDetails && <section className="settings-category-header">
        <button type="button" className="settings-back-button" onClick={leaveSettingsCategory}><ArrowRight size={16} aria-hidden="true" />Back to Settings</button>
        <div><span className="settings-category-icon"><categoryDetails.icon size={21} aria-hidden="true" /></span><div><h2>{categoryDetails.title}</h2><p>{categoryDetails.description}</p></div></div>
      </section>}

      {currentTab === 'Settings' && activeSettingsCategory === 'Account & Profile' && (
        <Panel title="Account & Profile" className="page-wide-panel">
          <details id="profile-settings" className="settings-disclosure" open={profileExpanded} onToggle={(event) => setProfileExpanded(event.currentTarget.open)}>
          <summary>{profileDraft.role ? `Your profile · ${profileDraft.role}${profileDraft.primaryGoal ? ` · ${profileDraft.primaryGoal}` : ''}` : 'Your profile · Add your role and main focus'}</summary>
          <div className="page-settings">
            <aside className="settings-overview">
              <span><ShieldCheck size={20} /></span>
              <h3>Your profile</h3>
              <p>These details personalise LifeOS recommendations and remain in your workspace.</p>
            </aside>
            <form
              className="page-appearance"
              onSubmit={(event) => {
                event.preventDefault();
                if (!profileIsDirty) {
                  setProfileSaveMessage('There are no profile changes to save.');
                  return;
                }
                onUpdateProfile({
                  ...profileDraft,
                  onboardingComplete: true,
                });
                setProfileDraft((draft) => ({ ...draft, onboardingComplete: true }));
                setProfileExpanded(false);
                setProfileSaveMessage('Profile updated. LifeOS saves workspace changes and syncs them when online.');
              }}
            >
              <h3>Personal profile</h3>
              <p>Answer what you can. Every field is optional, and you can change these answers later.</p>
              <div className="settings-first-time-tip"><strong>Not sure what to write?</strong><span>Choose the closest option or leave a field blank. Short answers work best.</span></div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-200">Age range <span className="settings-field-hint">Optional</span>
                  <select name="ageRange" value={profileDraft.ageRange} onChange={(event) => updateProfileDraft({ ageRange: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Prefer not to say</option><option>Under 18</option><option>18-24</option><option>25-34</option><option>35-44</option><option>45-54</option><option>55+</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-200">Your role
                  <select name="role" value={profileDraft.role} onChange={(event) => updateProfileDraft({ role: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Choose one</option><option>Student</option><option>Employee</option><option>Self-employed</option><option>Business owner</option><option>Parent or caregiver</option><option>Retired or exploring</option><option>Other</option>
                  </select>
                </label>
              </div>
              <label className="mt-3 block text-xs font-bold text-slate-200">What would you like help with?
                <input name="primaryGoal" value={profileDraft.primaryGoal} onChange={(event) => updateProfileDraft({ primaryGoal: event.target.value })} placeholder="For example: finish my studies or save for a home" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
                <small className="settings-field-hint">One goal is enough. You can also skip this.</small>
              </label>
              <label className="mt-3 block text-xs font-bold text-slate-200">What usually gets in the way?
                <textarea name="biggestChallenge" value={profileDraft.biggestChallenge} onChange={(event) => updateProfileDraft({ biggestChallenge: event.target.value })} placeholder="For example: I get distracted or I find it hard to plan my week" rows={2} className="mt-1 w-full resize-none rounded-lg border border-slate-200 px-3 py-2" />
              </label>
              <div className="mt-3">
                <span className="text-xs font-bold text-slate-200">What would you like support with?</span>
                <small className="settings-field-hint">Choose any that fit. There are no wrong answers.</small>
                <div className="mt-2 flex flex-wrap gap-2">
                  {['Time management', 'Focus', 'Wellbeing', 'Money', 'Study', 'Career', 'Relationships'].map((area) => (
                    <label key={area} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs">
                      <input type="checkbox" name="supportAreas" value={area} checked={profileDraft.supportAreas.includes(area)} onChange={(event) => updateProfileDraft({ supportAreas: event.target.checked ? [...new Set([...profileDraft.supportAreas, area])] : profileDraft.supportAreas.filter((item) => item !== area) })} className="mr-1.5" />{area}
                    </label>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-200">When do you usually have the most energy?
                  <select name="dailyRhythm" value={profileDraft.dailyRhythm} onChange={(event) => updateProfileDraft({ dailyRhythm: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"><option value="">Choose one</option><option>Mostly mornings</option><option>Mostly afternoons</option><option>Mostly evenings</option><option>Varies each day</option></select>
                </label>
                <label className="text-xs font-bold text-slate-200">How often should LifeOS check in?
                  <select name="preferredCheckIn" value={profileDraft.preferredCheckIn} onChange={(event) => updateProfileDraft({ preferredCheckIn: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"><option value="">Choose one</option><option>Daily</option><option>Every few days</option><option>Weekly</option></select>
                </label>
              </div>
              <p className={`profile-save-feedback ${profileIsDirty ? 'is-unsaved' : ''}`} role="status">{profileIsDirty ? 'Unsaved profile changes. Save to apply them.' : profileSaveMessage || 'Profile settings are saved.'}</p>
              <div className="profile-save-actions"><button type="button" disabled={!profileIsDirty} onClick={() => { setProfileDraft(profile); setProfileSaveMessage('Profile edits discarded.'); }} className="profile-cancel-button">Cancel</button><button type="submit" disabled={!profileIsDirty} className="profile-save-button rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white"><Check size={16} />{profileIsDirty ? 'Save profile' : 'Profile saved'}</button></div>
            </form>
          </div>
          </details>
          <section className="settings-account-security"><h3>Account security</h3><p>Signed in as <strong>{userEmail || 'LifeOS account'}</strong>.</p><button type="button" className="text-action" disabled={accountActionBusy || !userEmail} onClick={async () => {
            setAccountActionBusy(true); setAccountActionFeedback('');
            try { await onRequestPasswordReset(userEmail); setAccountActionFeedback('Password reset instructions were sent to your account email.'); }
            catch (error) { setAccountActionFeedback(error instanceof Error ? error.message : 'Password reset could not be requested.'); }
            finally { setAccountActionBusy(false); }
          }}>{accountActionBusy ? 'Sending…' : 'Send password reset email'}</button>{accountActionFeedback && <p role="status">{accountActionFeedback}</p>}</section>
        </Panel>
      )}

      {currentTab === 'Settings' && (isNotificationCategory || isAlarmCategory || isAiCategory || isDeviceCategory) && (
        <Panel title={activeSettingsCategory ?? 'Notifications & Alerts'} className="page-wide-panel">
          <details id="notification-settings" className="settings-disclosure" open><summary>{intelligence.alarms.length ? `Notifications and alarms · ${intelligence.alarms.filter((alarm) => alarm.enabled).length} alarms on · ${intelligence.alarmSound === 'lifeos' ? 'LifeOS classic' : intelligence.alarmSound === 'device' ? deviceSoundName || 'Device sound' : intelligence.alarmSound}` : `Notifications and alarms · ${intelligence.alarmSound === 'lifeos' ? 'LifeOS classic' : intelligence.alarmSound === 'device' ? deviceSoundName || 'Device sound' : intelligence.alarmSound}`}</summary>
          <div className="intelligence-settings">
            {isAiCategory && <label><span><strong>AI assistant</strong><small>Allow the assistant to use relevant parts of your workspace when you ask.</small></span><input type="checkbox" checked={intelligence.aiEnabled} onChange={(event) => updateSettingsIntelligence({ ...intelligence, aiEnabled: event.target.checked })} /></label>}
            {(isNotificationCategory || isDeviceCategory) && <>
            <label><span><strong>Browser notifications</strong><small>Site-open alerts use browser permission. Push reminders can arrive after LifeOS closes once this device and a server scheduler are configured.</small></span><input type="checkbox" checked={intelligence.browserNotifications} onChange={async (event) => {
              const enabled = event.target.checked;
              setNotificationFeedback('');
              if (!enabled) { updateSettingsIntelligence({ ...intelligence, browserNotifications: false }); return; }
              if (!('Notification' in window)) { setNotificationFeedback('This browser does not support browser notifications. In-app pop-ups can still be used.'); return; }
              let permission = Notification.permission;
              try { if (permission === 'default') permission = await Notification.requestPermission(); }
              catch { setNotificationFeedback('The browser could not request notification permission. Check its site settings and try again.'); return; }
              if (permission !== 'granted') { setNotificationFeedback('Notifications are blocked. Allow them for LifeOS in your browser settings, then try again.'); return; }
              updateSettingsIntelligence({ ...intelligence, browserNotifications: true });
              setNotificationFeedback('Browser notifications are enabled.');
            }} /></label>
            {isDeviceCategory && <><div className="notification-permission-row"><span>Background push for this browser</span><button type="button" className="text-action" onClick={() => void enableWebPush()} disabled={pushBusy}>{pushBusy ? 'Working…' : 'Enable push on this device'}</button></div>
            <div className="notification-permission-row"><span>Queues a real server-delivered push for about one minute from now.</span><button type="button" className="text-action" onClick={() => void sendScheduledPushTest()} disabled={pushBusy}>Schedule test reminder</button></div></>}
            <div className="notification-permission-row"><span>{'Notification' in window ? `Browser permission: ${Notification.permission}` : 'Browser notifications are not supported here'}</span><button type="button" className="text-action" disabled={!intelligence.browserNotifications || !('Notification' in window) || Notification.permission !== 'granted'} onClick={() => {
              try { new Notification('LifeOS test notification', { body: 'Browser notifications are working on this device.' }); setNotificationFeedback('Test notification sent.'); }
              catch { setNotificationFeedback('The browser could not show a notification. Check its permission settings.'); }
            }}>Send test notification</button></div>
            {notificationFeedback && <p className="settings-notification-feedback" role="status">{notificationFeedback}</p>}
            {isNotificationCategory && <label><span><strong>In-app pop-ups</strong><small>Show reminder cards while LifeOS is open.</small></span><input type="checkbox" checked={intelligence.popupNotifications} onChange={(event) => updateSettingsIntelligence({ ...intelligence, popupNotifications: event.target.checked })} /></label>}
            {(isNotificationCategory || isAlarmCategory) && <label><span><strong>Default alarm ringtone</strong><small>Choose a built-in LifeOS tone or a sound file saved on this device.</small></span><select value={intelligence.alarmSound} onChange={(event) => updateSettingsIntelligence({ ...intelligence, alarmSound: event.target.value as IntelligenceSettings['alarmSound'] })}><option value="lifeos">LifeOS classic</option><option value="gentle">Gentle</option><option value="digital">Digital</option><option value="device" disabled={!deviceSoundName}>{deviceSoundName ? "Selected device sound" : "Device sound unavailable here"}</option><option value="silent">Silent</option></select></label>}
            </>}
            {isAlarmCategory && <>
            <div className="alarm-device-picker"><label><span><strong>Choose audio from this device</strong><small>MP3, WAV, OGG, M4A, AAC, or WebM · up to 5 MB and 30 seconds. Saved only in this browser.</small></span><input type="file" accept="audio/*,.mp3,.wav,.ogg,.oga,.m4a,.aac,.webm" onChange={(event) => { const file = event.target.files?.[0] ?? null; event.target.value = ''; if (file) { setSettingsDirty(true); onSelectDeviceSound(file); } }} /></label>{deviceSoundName && <div className="alarm-device-selected"><span>Using {deviceSoundName}</span><button type="button" className="text-action" onClick={() => { setSettingsDirty(true); onSelectDeviceSound(null); }}>Remove</button></div>}{deviceSoundError && <p className="alarm-device-error" role="alert">{deviceSoundError}</p>}</div>
            <div className="alarm-settings-card"><div className="settings-history-heading"><div><h3 className="settings-section-title">Alarms</h3><p>Alarms can sound only while LifeOS is open in this browser. The operating system and device volume control final loudness.</p></div><button type="button" className="text-action" onClick={onPreviewAlarmSound}>Test alarm sound</button></div>
              <form className="alarm-create-form" onSubmit={(event) => { event.preventDefault(); if (!alarmDays.length) return; onPreviewAlarmSound(); updateSettingsIntelligence({ ...intelligence, alarms: [...intelligence.alarms, { id: 'alarm-' + Date.now(), label: alarmLabel.trim() || 'Alarm', time: alarmTime, weekdays: alarmDays, enabled: true }] }); }}><input aria-label="Alarm name" placeholder="e.g. Morning routine" value={alarmLabel === 'Alarm' ? '' : alarmLabel} onChange={(event) => setAlarmLabel(event.target.value || 'Alarm')} maxLength={48} /><input aria-label="Alarm time" type="time" value={alarmTime} onChange={(event) => setAlarmTime(event.target.value)} /><button className="panel-action" type="submit" disabled={!alarmDays.length}><Plus size={14} /> Add alarm</button><div className="alarm-weekdays">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => <label key={day}><input type="checkbox" checked={alarmDays.includes(index)} onChange={(event) => setAlarmDays((days) => event.target.checked ? [...days, index].sort() : days.filter((item) => item !== index))} />{day}</label>)}</div></form>
              {intelligence.alarms.length ? <div className="alarm-list">{intelligence.alarms.map((alarm) => <div className="alarm-row" key={alarm.id}><div><strong>{alarm.time}</strong><span>{alarm.label} ? {alarm.weekdays.map((day) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day]).join(', ') || 'No repeat days'}</span></div><label className="alarm-enabled"><input type="checkbox" checked={alarm.enabled} onChange={(event) => updateSettingsIntelligence({ ...intelligence, alarms: intelligence.alarms.map((item) => item.id === alarm.id ? { ...item, enabled: event.target.checked } : item) })} />Enabled</label><button type="button" className="text-action" onClick={() => updateSettingsIntelligence({ ...intelligence, alarms: intelligence.alarms.filter((item) => item.id !== alarm.id) })}>Delete</button></div>)}</div> : <p className="empty-state">No alarms set. Add one above.</p>}
            </div>
            </>}
            {isNotificationCategory && <label><span><strong>Automation notification timing</strong><small>Choose immediate automation alerts or one daily summary at 8 pm East Africa time.</small></span><select value={intelligence.notificationFrequency} onChange={(event) => updateSettingsIntelligence({ ...intelligence, notificationFrequency: event.target.value as IntelligenceSettings['notificationFrequency'] })}><option value="immediate">Immediate</option><option value="daily-digest">Daily digest</option></select></label>}
          </div>
          </details>
          {isNotificationCategory && <details id="automation-settings" className="settings-disclosure" open><summary>Automation rules · {intelligence.automationRules.filter((rule) => rule.enabled).length} enabled</summary>
          <div className="automation-rule-list">
            {[
              ['deadline-reminders', 'Upcoming task deadlines', 'Notify me when an incomplete task is due within 24 hours.'],
              ['daily-briefing', 'Daily briefing', 'Summarise today’s tasks, events and remaining habits after 8 am.'],
              ['habit-checkin', 'Evening habit check-in', 'Remind me about habits left unchecked after 8 pm.'],
              ['budget-alerts', 'Budget threshold alerts', 'Notify me when a recorded category budget reaches its warning threshold.'],
              ['goal-progress', 'Goal pace review', 'Show a weekly reminder when a dated goal appears behind its current pace.'],
              ['monthly-financial-summary', 'Monthly money summary', 'Show recorded income and expenses from the previous month when you open LifeOS.'],
            ].map(([id, title, description]) => {
              const rule = intelligence.automationRules.find((item) => item.id === id);
              return <label key={id}><span><strong>{title}</strong><small>{description}</small></span><input type="checkbox" checked={rule?.enabled ?? false} onChange={(event) => updateSettingsIntelligence({ ...intelligence, automationRules: intelligence.automationRules.map((item) => item.id === id ? { ...item, enabled: event.target.checked } : item) })} /></label>;
            })}
          </div>
          </details>}
          {isNotificationCategory && <details className="settings-disclosure" open><summary>Notification categories and history</summary>
          <h3 className="settings-section-title">Notification categories</h3>
          <p className="settings-inline-help">Choose which types of reminders LifeOS may create. These controls do not enable background delivery.</p>
          <div className="notification-category-all"><label><input type="checkbox" checked={Object.values(intelligence.notificationCategories).every(Boolean)} onChange={(event) => updateSettingsIntelligence({ ...intelligence, notificationCategories: Object.fromEntries(Object.keys(intelligence.notificationCategories).map((category) => [category, event.target.checked])) as IntelligenceSettings['notificationCategories'] })} />Enable all categories</label><button type="button" className="text-action" onClick={() => updateSettingsIntelligence({ ...intelligence, notificationCategories: Object.fromEntries(Object.keys(intelligence.notificationCategories).map((category) => [category, false])) as IntelligenceSettings['notificationCategories'] })}>Turn all off</button></div>
          <div className="notification-category-list">
            {(['tasks', 'calendar', 'habits', 'finance', 'goals', 'briefing'] as const).map((category) => <label key={category}><input type="checkbox" checked={intelligence.notificationCategories[category]} onChange={(event) => updateSettingsIntelligence({ ...intelligence, notificationCategories: { ...intelligence.notificationCategories, [category]: event.target.checked } })} />{category[0].toUpperCase() + category.slice(1)}</label>)}
          </div>
          <div className="settings-history-heading"><div><h3 className="settings-section-title">Automation history</h3><p>Rules create reminders only; they do not change tasks, finances, or goals.</p></div><button type="button" className="text-action" onClick={() => updateSettingsIntelligence({ ...intelligence, automationHistory: [] })}>Clear history</button></div>
          {intelligence.automationHistory.length ? <div className="automation-history-list">{[...intelligence.automationHistory].reverse().slice(0, 8).map((entry) => <div className="automation-history-row" key={entry.id}><span>{entry.ruleId.replaceAll('-', ' ')}</span><strong>Reminder created</strong><time>{new Date(entry.executedAt).toLocaleString()}</time></div>)}</div> : <p className="empty-state">No automation has run yet. Enable a rule to start its checks while LifeOS is open.</p>}
          <div className="settings-history-heading"><p className="settings-retention-note">Activity history keeps up to 500 task completion events in your private workspace.</p><button type="button" className="text-action" onClick={() => updateSettingsIntelligence({ ...intelligence, activityEvents: [] })}>Clear activity history</button></div>
          </details>}
        </Panel>
      )}

      {currentTab === 'AI Assistant' && (
        <Panel title="LifeOS Intelligence" className="page-wide-panel">
          <div className="page-ai">
            <span className="assistant-orb"><BrainCircuit size={44} /></span>
            <div><h2>Make a plan. Find your focus.</h2><p>Ask LifeOS AI to help organise your schedule, review a goal, or find a better next step.</p><button className="panel-action" onClick={onOpenAssistant}><Sparkles size={14} /> Start a conversation</button></div>
          </div>
        </Panel>
      )}

      {currentTab === 'Settings' && ['Time & Scheduling', 'Appearance & Display', 'Personalisation', 'Privacy & Security', 'Data & Backup', 'AI & Intelligence', 'Accessibility'].includes(activeSettingsCategory ?? '') && (
        <div id="personalisation-settings"><Panel title={activeSettingsCategory ?? 'Personalisation'} className="page-wide-panel">
          <PersonalizationCenter
            value={personalization}
            onSave={async (value) => {
              setSettingsSaving(true);
              onUpdatePersonalization(value);
              try { await onSaveSettings({ personalization: value }); setSettingsDirty(false); }
              catch (error) { setSettingsDirty(true); throw error; }
              finally { setSettingsSaving(false); }
            }}
            onExport={onExportWorkspace}
            onClearOfflineCopy={onClearOfflineCopy}
            onDeleteAccount={onDeleteAccount}
            aiEnabled={intelligence.aiEnabled}
            settingsCategory={activeSettingsCategory ?? undefined}
            onDirtyChange={setPersonalizationDirty}
            onAiToggle={(enabled) => updateSettingsIntelligence({ ...intelligence, aiEnabled: enabled })}
          />
        </Panel></div>
      )}

      {currentTab === 'Settings' && activeSettingsCategory === 'About & Support' && <Panel title="About & Support" className="page-wide-panel">
        <div className="settings-about-card"><span className="settings-category-icon"><LifeOSLogo size={24} /></span><div><h3>LifeOS</h3><p>Your personal command centre for planning, habits, goals and everyday progress.</p><small>Web app · Version 0.0.0</small></div></div>
        <div className="settings-about-links"><button type="button" onClick={() => onSelectTab('Help & Support')}><HelpCircle size={17} />Help &amp; Support<ChevronRight size={16} /></button><p>Privacy policy, terms and external support links can be added when their published destinations are available.</p></div>
      </Panel>}

      {currentTab === 'Settings' && activeSettingsCategory && (!['Time & Scheduling', 'Appearance & Display', 'Personalisation', 'Privacy & Security', 'Data & Backup', 'AI & Intelligence', 'Accessibility'].includes(activeSettingsCategory) || settingsDirty || profileIsDirty) && <div className="settings-category-actions">
        <span role="status" className={settingsSaveMessage.startsWith('LifeOS could not') ? 'settings-save-error' : ''}>{settingsDirty || profileIsDirty ? 'You have changes to save.' : settingsSaveMessage || (personalizationDirty ? 'You have changes to save.' : 'Your saved settings are up to date.')}</span>
        <button type="button" className="primary-action" disabled={settingsSaving || !(settingsDirty || profileIsDirty || personalizationDirty)} onClick={() => void saveSettingsCategory()}><Check size={15} />{settingsSaving ? 'Saving…' : 'Save Changes'}</button>
      </div>}

      {currentTab === 'Help & Support' && (
        <Panel title="How can we help?" className="page-wide-panel">
          <div className="page-help-grid">
            <button type="button" onClick={onOpenAssistant}>
              <BrainCircuit size={20} />
              <b>Ask the LifeOS Assistant</b>
              <small>Get guidance with your tasks, schedule, habits, or goals.</small>
              <ArrowRight size={14} />
            </button>
          </div>
        </Panel>
      )}
    </div>
  );
}

export function ReferenceDashboard({
  currentTab,
  tasks,
  events,
  habits,
  goals,
  finance,
  notificationCount,
  onSelectTab,
  onToggleTask,
  onToggleHabitToday,
  onOpenSearch,
  onOpenNotifications,
  onOpenAssistant,
  onOpenProfile,
  onOpenPremium,
  onOpenTasks,
  onOpenCalendar,
  onOpenHabits,
  onOpenFinance,
  onOpenGoals,
  profile,
  userName,
  onUpdateProfile,
  intelligence,
  onUpdateIntelligence,
  onPreviewAlarmSound,
  deviceSoundName,
  deviceSoundError,
  onSelectDeviceSound,
  personalization,
  onUpdatePersonalization,
  onExportWorkspace,
  onClearOfflineCopy,
  onDeleteAccount,
  onSaveSettings,
  userEmail,
  onRequestPasswordReset,
  isDashboardLoading,
  isOnline,
  syncStatus,
}: ReferenceDashboardProps) {
  const [now, setNow] = useState(() => new Date());
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(personalization.general.navigationStyle === 'compact');
  const [calendarDateKey, setCalendarDateKey] = useState(() => getKenyaDateKey(new Date()));
  const [calendarView, setCalendarView] = useState<CalendarView>('month');
  const [noteDraft, setNoteDraft] = useState('');
  const menuRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => setIsSidebarCollapsed(personalization.general.navigationStyle === 'compact'), [personalization.general.navigationStyle]);
  useEffect(() => setCalendarView(personalization.general.defaultCalendarView), [personalization.general.defaultCalendarView]);
  useEffect(() => {
    const handleWorkflowNavigation = (event: Event) => {
      const destination = (event as CustomEvent<NavItem>).detail;
      if (destination) onSelectTab(destination);
    };
    window.addEventListener('lifeos:navigate', handleWorkflowNavigation);
    return () => window.removeEventListener('lifeos:navigate', handleWorkflowNavigation);
  }, [onSelectTab]);

  useEffect(() => {
    const closeOnDesktopResize = () => {
      if (window.innerWidth > 720) setIsMobileMenuOpen(false);
    };
    window.addEventListener('resize', closeOnDesktopResize);
    return () => window.removeEventListener('resize', closeOnDesktopResize);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileMenuOpen(false);
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
    };
  }, [isMobileMenuOpen]);

  const todayKey = getKenyaDateKey(now);
  const activeMode = personalization.modes.find((mode) => mode.id === personalization.activeModeId) ?? personalization.modes[0];
  const activeLayout = personalization.layouts.find((layout) => layout.id === activeMode?.layoutId) ?? personalization.layouts.find((layout) => layout.id === personalization.activeLayoutId);
  const widgetPreference = (id: DashboardWidgetId) => activeLayout?.widgets.find((widget) => widget.id === id);
  const widgetProps = (id: DashboardWidgetId) => {
    const index = activeLayout?.widgets.findIndex((widget) => widget.id === id) ?? -1;
    const preference = widgetPreference(id);
    return { visible: preference?.visible ?? false, widgetSize: preference?.size, style: { order: index < 0 ? 100 : index } as CSSProperties };
  };
  const isModuleVisible = (tab: NavItem) => tab === 'Dashboard' || !activeMode || activeMode.visibleModules.includes(tab);
  const switchLifeMode = (modeId: string) => {
    const nextMode = personalization.modes.find((mode) => mode.id === modeId);
    if (!nextMode) return;
    onUpdatePersonalization({ ...personalization, activeModeId: modeId, activeLayoutId: nextMode.layoutId });
    if (!nextMode.visibleModules.includes(currentTab)) onSelectTab('Dashboard');
  };
  const quickActionClick = (action: QuickActionId) => {
    if (action === 'create-task') onOpenTasks();
    if (action === 'add-event') onOpenCalendar();
    if (action === 'record-expense') onOpenFinance();
    if (action === 'create-goal') onOpenGoals();
    if (action === 'record-habit') onOpenHabits();
    if (action === 'assistant') onOpenAssistant();
    if (action === 'add-note') {
      onSelectTab('Dashboard');
      window.setTimeout(() => document.getElementById('dashboard-note')?.focus(), 0);
    }
  };
  const quickActionIcon = (action: QuickActionId) => action === 'add-event' ? <CalendarPlus size={15} />
    : action === 'record-expense' ? <Wallet size={15} />
      : action === 'create-goal' ? <Target size={15} />
        : action === 'record-habit' ? <Flame size={15} />
          : action === 'assistant' ? <Sparkles size={15} /> : <Plus size={15} />;
  const calendarDate = getDateFromKey(calendarDateKey);
  const monthName = new Intl.DateTimeFormat('en-KE', { timeZone: personalization.general.timeZone, month: 'long' }).format(calendarDate);
  const selectedDateEvents = getEventsOnDate(events, tasks, habits, calendarDateKey);
  const completedTasks = tasks.filter((task) => task.completed).length;
  const openTasks = tasks.length - completedTasks;
  const dailyProgress = getDailyProgress(tasks, habits, now);
  const priorityTasks = getPriorityTasks(tasks, now, 5);
  const habitAnalytics = new Map(habits.map((habit) => [habit.id, getHabitAnalytics(habit, now)]));
  const completedHabitsToday = [...habitAnalytics.values()].filter((analytics) => analytics.completedToday).length;
  const averageGoalProgress = goals.length
    ? Math.round(goals.reduce((sum, goal) => sum + getGoalProgress(goal, finance.contributions), 0) / goals.length)
    : null;
  const financeHasData = hasFinanceData(finance);
  const financeSummary = getFinanceSummary(finance);
  const lifeInsights = buildLifeInsights({ tasks, events, habits, goals, finance, activityEvents: intelligence.activityEvents }, now);
  const financeChart = getFinanceChart(financeSummary.chartPoints, 170, 58);
  const upcomingDeadlines = tasks.filter((task) => !task.completed && task.dueAt && new Date(task.dueAt).getTime() >= now.getTime() && new Date(task.dueAt).getTime() <= now.getTime() + 7 * 86_400_000).sort((a, b) => Date.parse(a.dueAt!) - Date.parse(b.dueAt!)).slice(0, 5);
  const taskCompletionsThisWeek = intelligence.activityEvents.filter((item) => item.action === 'completed' && Date.now() - Date.parse(item.occurredAt) <= 7 * 86_400_000).length;
  const shiftCalendar = (amount: number) => {
    setCalendarDateKey((dateKey) => shiftCalendarDate(dateKey, amount, calendarView));
  };
  return (
    <main className="lifeos-app">
      <header className="lifeos-header">
        <button
          className="brand-lockup"
          onClick={() => onSelectTab('Dashboard')}
          aria-label="LifeOS dashboard"
        >
          <span className="brand-mark"><LifeOSLogo size={48} /></span>
          <span className="brand-copy">
            <strong>LifeOS</strong>
            <small>Your Life. Organised. Intelligent. Connected.</small>
          </span>
        </button>
        <div className="header-context" aria-live="polite">
          <strong>{currentTab === 'Dashboard' ? 'Your personal command centre' : currentTab}</strong>
          <span>{formatKenyaDate(now)} · {formatKenyaTime(now)}</span>
          <label className="life-mode-switcher">Life mode<select aria-label="Life mode" value={activeMode?.id ?? ''} onChange={(event) => switchLifeMode(event.target.value)}>{personalization.modes.map((mode) => <option key={mode.id} value={mode.id}>{mode.name}</option>)}</select></label>
        </div>
        <div className="header-actions" role="group" aria-label="Workspace actions">
          <span className={`connection-status ${syncStatus === 'saved' ? 'online' : 'offline'}`} role="status" aria-live="polite">
            <i aria-hidden="true" />{syncStatus === 'saved' ? 'Synced' : syncStatus === 'syncing' ? 'Syncing' : syncStatus === 'pending' ? 'Waiting to sync' : syncStatus === 'conflict' ? 'Sync conflict' : syncStatus === 'offline-pending' ? 'Offline · changes saved here' : 'Offline'}
          </span>
          <button type="button" onClick={onOpenSearch} aria-label="Search LifeOS" title="Search LifeOS"><Search size={19} /></button>
          <button type="button" onClick={onOpenNotifications} aria-label={`Notifications${notificationCount ? `, ${notificationCount} unread` : ''}`} title="Notifications">
            <Bell size={19} />{notificationCount > 0 && <i>{notificationCount}</i>}
          </button>
          <button type="button" className="header-avatar" onClick={onOpenProfile} aria-label={`Open ${userName}'s profile`} title={userName}>
            {getInitials(userName)}
          </button>
        </div>
      </header>

      <div className={`lifeos-workspace${isSidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
        <nav ref={menuRef} className={`main-menu${isMobileMenuOpen ? ' mobile-open' : ''}`} aria-label="Main menu">
          <button
            type="button"
            className="sidebar-collapse-toggle"
            onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
            aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!isSidebarCollapsed}
            aria-controls="main-menu-list"
            title={isSidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}
          >
            {isSidebarCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            <span>{isSidebarCollapsed ? 'Expand menu' : 'Collapse menu'}</span>
          </button>
          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
            aria-controls="main-menu-list"
          >
            <Menu size={18} />
            <span>Menu</span>
            <strong>{currentTab}</strong>
            <ChevronDown size={18} />
          </button>
          <div className="main-menu-items" id="main-menu-list" aria-label="Application sections">
            {navigationGroups.map(({ label, items }) => items.some(({ name }) => isModuleVisible(name)) && (
              <div className="nav-group" key={label}>
                <span className="nav-group-label">{label}</span>
                {items.filter(({ name }) => isModuleVisible(name)).map(({ name, icon: Icon }) => (
                  <button
                    type="button"
                    key={name}
                    className={currentTab === name ? 'active' : ''}
                    onClick={() => {
                      onSelectTab(name);
                      setIsMobileMenuOpen(false);
                    }}
                    aria-label={name}
                    aria-current={currentTab === name ? 'page' : undefined}
                    title={isSidebarCollapsed ? name : undefined}
                  >
                    <Icon size={18} /><span>{name}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </nav>
        <div className="workspace-content">
          {currentTab === 'Dashboard' && isDashboardLoading ? (
            <div className="dashboard-loading-grid" role="status" aria-live="polite">
              <span className="sr-only">Loading your workspace</span>
              <div className="dashboard-skeleton skeleton-wide" />
              <div className="dashboard-skeleton" />
              <div className="dashboard-skeleton" />
              <div className="dashboard-skeleton" />
            </div>
          ) : currentTab === 'Dashboard' ? (
            <div className="dashboard-grid">
              <Panel {...widgetProps('intelligence')} title="Life intelligence" className="widget-intelligence" action={<button type="button" className="panel-action" onClick={onOpenAssistant}><Sparkles size={14} /> Ask assistant</button>}>
                {lifeInsights.length ? (
                  <div className="intelligence-list">
                    {lifeInsights.map((insight) => {
                      const openArea = insight.area === 'reports' ? () => onSelectTab('Reports')
                        : insight.area === 'tasks' ? onOpenTasks
                        : insight.area === 'calendar' ? onOpenCalendar
                          : insight.area === 'habits' ? onOpenHabits
                            : insight.area === 'finance' ? onOpenFinance : onOpenGoals;
                      return (
                        <article className={`intelligence-item intelligence-${insight.level}`} key={insight.id}>
                          <span className="intelligence-indicator" aria-hidden="true"><Sparkles size={15} /></span>
                          <div><strong>{insight.title}</strong><p>{insight.explanation}</p></div>
                          <button type="button" className="intelligence-action" onClick={openArea}>{insight.action}<ArrowRight size={14} /></button>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="dashboard-empty intelligence-empty">
                    <span><ShieldCheck size={20} /></span>
                    <p>No immediate risks found in your saved plans. Trend predictions will become available as more history is recorded.</p>
                  </div>
                )}
              </Panel>
              <Panel {...widgetProps('overview')} title="Your day, at a glance" className="widget-overview">
                <div className="dashboard-welcome">
                  <div>
                    <span className="eyebrow">{getKenyaGreeting(now)}, {getFirstName(userName)}.</span>
                    <p>A clear view of what matters, based on your workspace.</p>
                  </div>
                  <div className="dashboard-primary-actions">
                    {activeMode.quickActions.slice(0, 2).map((action) => <button type="button" className={action === activeMode.quickActions[0] ? 'primary-action' : ''} key={action} onClick={() => quickActionClick(action)}>{quickActionIcon(action)} {action === 'create-task' ? 'Add a task' : action === 'add-event' ? 'Plan an event' : action === 'record-expense' ? 'Record expense' : action === 'create-goal' ? 'Create goal' : action === 'record-habit' ? 'Record habit' : 'Ask assistant'}</button>)}
                  </div>
                </div>
                <div className="overview-stats">
                  <button type="button" onClick={onOpenTasks} className="stat-tile stat-blue">
                    <span><CheckCircle2 /> Open tasks</span><strong>{openTasks}</strong><small>{tasks.length} total</small>
                  </button>
                  <button type="button" onClick={onOpenHabits} className="stat-tile stat-green">
                    <span><Activity /> Habits today</span><strong>{habits.length ? `${completedHabitsToday}/${habits.length}` : '0'}</strong><small>{habits.length ? 'completed today' : 'none tracked yet'}</small>
                  </button>
                  <button type="button" onClick={onOpenGoals} className="stat-tile stat-purple">
                    <span><Goal /> Active goals</span><strong>{goals.length}</strong><small>{averageGoalProgress === null ? 'not started' : `${averageGoalProgress}% average progress`}</small>
                  </button>
                  <button type="button" onClick={onOpenTasks} className="stat-tile stat-cyan">
                    <span><Check /> Due today</span><strong>{dailyProgress.tasksDueToday}</strong><small>{dailyProgress.completedTasks} completed</small>
                  </button>
                </div>
              </Panel>

              <Panel {...widgetProps('progress')} title="Today's progress" className="widget-progress">
                {dailyProgress.total ? (
                  <div className="daily-progress-content">
                    <span className="daily-progress-ring" style={{ background: `conic-gradient(var(--accent-cyan) ${dailyProgress.percentage}%, rgba(148, 163, 184, .18) ${dailyProgress.percentage}% 100%)` }}>
                      <span>{dailyProgress.percentage}%</span>
                    </span>
                    <div>
                      <strong>{dailyProgress.completed} of {dailyProgress.total} complete</strong>
                      <p>{dailyProgress.completedTasks} of {dailyProgress.tasksDueToday} tasks due today and {dailyProgress.completedHabits} of {dailyProgress.habitsTracked} habits done.</p>
                    </div>
                  </div>
                ) : (
                  <div className="dashboard-empty">
                    <span><Activity size={20} /></span>
                    <p>No daily activity to measure yet. Add a task due today or start a habit to see your progress.</p>
                  </div>
                )}
              </Panel>

              <Panel {...widgetProps('tasks')} title="Your priorities" className="widget-tasks" action={<button type="button" className="panel-action" onClick={onOpenTasks}><Plus size={14} /> New task</button>}>
                <div className="priority-task-list">
                  {priorityTasks.length ? priorityTasks.map((task) => (
                    <div className="priority-task-row" key={task.id}>
                      <button type="button" className="task-check" onClick={() => onToggleTask(task.id)} aria-label={`Complete ${task.title}`} />
                      <button type="button" className="priority-task-title" onClick={onOpenTasks}>{task.title}</button>
                      <span className={`priority-tag priority-${(task.priority || 'Normal').toLowerCase()}`}>{task.priority || 'Normal'}</span>
                      <small className={getTaskDeadlineLabel(task, now) === 'Overdue' ? 'deadline-overdue' : ''}>{getTaskDeadlineLabel(task, now)}</small>
                    </div>
                  )) : (
                    <div className="dashboard-empty">
                      <span><CheckCircle2 size={20} /></span>
                      <p>{tasks.length ? 'All your tasks are complete. Nice work.' : 'No tasks yet. Add one to start shaping your day.'}</p>
                    </div>
                  )}
                  {tasks.length > 5 && <button type="button" className="text-action" onClick={onOpenTasks}>See all tasks <ArrowRight size={14} /></button>}
                </div>
              </Panel>

              <Panel {...widgetProps('calendar')} title="Your schedule" className="widget-calendar" action={<button type="button" className="text-action" onClick={onOpenCalendar}>Open calendar <ArrowRight size={14} /></button>}>
                <div className="calendar-toolbar">
                  <div className="calendar-period-controls">
                    <button type="button" onClick={() => shiftCalendar(-1)} aria-label={`Previous ${calendarView}`}><ChevronLeft size={16} /></button>
                    <span className="month-label">{calendarView === 'month' ? `${monthName} ${calendarDate.getUTCFullYear()}` : formatKenyaDate(calendarDate)}</span>
                    <button type="button" onClick={() => shiftCalendar(1)} aria-label={`Next ${calendarView}`}><ChevronRight size={16} /></button>
                  </div>
                  <div className="calendar-view-switch" role="group" aria-label="Dashboard calendar view">
                    {(['month', 'week', 'day'] as const).map((view) => (
                      <button type="button" key={view} className={calendarView === view ? 'chosen' : ''} aria-pressed={calendarView === view} onClick={() => setCalendarView(view)}>
                        {view[0].toUpperCase() + view.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
                <CalendarDateSelector dateKey={calendarDateKey} view={calendarView} events={events} tasks={tasks} habits={habits} todayKey={todayKey} firstDayOfWeek={personalization.general.firstDayOfWeek} timeZone={personalization.general.timeZone} onSelectDate={setCalendarDateKey} onOpenTasks={onOpenTasks} onOpenHabits={onOpenHabits} />
                <div className="dashboard-agenda">
                  <h3>Schedule · {formatKenyaDate(calendarDate)}</h3>
                  {selectedDateEvents.length ? selectedDateEvents.map((event) => (
                    <button type="button" className={`agenda-event event-${event.color}`} key={event.id} onClick={event.source === 'task' ? onOpenTasks : event.source === 'habit' ? onOpenHabits : onOpenCalendar}>
                      <span className="agenda-icon"><CalendarDays size={15} /></span>
                      <span><b>{event.startTime} – {event.endTime}</b><small>{event.title}</small></span>
                    </button>
                  )) : <p className="empty-state">No events scheduled for this date.</p>}
                </div>
              </Panel>

              <Panel {...widgetProps('habits')} title="Habits" className="widget-habits" action={<button type="button" className="panel-action" onClick={onOpenHabits}><Plus size={14} /> Add habit</button>}>
                {habits.length ? (
                  <div className="dashboard-habit-list">
                    {habits.slice(0, 4).map((habit) => (
                      <button type="button" key={habit.id} className="dashboard-habit-row" onClick={() => onToggleHabitToday(habit.id)}>
                        <span className={habitAnalytics.get(habit.id)?.completedToday ? 'habit-check done' : 'habit-check'}>{habitAnalytics.get(habit.id)?.completedToday && <Check size={11} />}</span>
                        <span><strong>{habit.name}</strong><small>{habitAnalytics.get(habit.id)?.currentStreak ?? 0} day streak</small></span>
                        <b>{habitAnalytics.get(habit.id)?.weeklyConsistency ?? habit.percentage}%</b>
                      </button>
                    ))}
                  </div>
                ) : <div className="dashboard-empty"><span><Flame size={20} /></span><p>No habits tracked yet. Start with one small routine.</p></div>}
              </Panel>

              <Panel {...widgetProps('goals')} title="Goals" className="widget-goals" action={<button type="button" className="panel-action" onClick={onOpenGoals}><Plus size={14} /> Add goal</button>}>
                {goals.length ? (
                  <div className="dashboard-goal-list">
                    {goals.slice(0, 4).map((goal) => (
                      <button type="button" className="dashboard-goal-row" key={goal.id} onClick={onOpenGoals}>
                        <span><strong>{goal.title}</strong><small>{goal.targetDate ? `Target ${formatKenyaDate(new Date(goal.targetDate))}` : 'No target date set'}</small></span>
                        <b>{getGoalProgress(goal, finance.contributions)}%</b>
                        <span className="goal-track"><i style={{ width: `${getGoalProgress(goal, finance.contributions)}%` }} /></span>
                      </button>
                    ))}
                  </div>
                ) : <div className="dashboard-empty"><span><Target size={20} /></span><p>No goals yet. Create one when you are ready to define a milestone.</p></div>}
              </Panel>

              <Panel {...widgetProps('finance')} title="Money overview" className="widget-finance" action={<button type="button" className="text-action" onClick={onOpenFinance}>Open finances <ArrowRight size={14} /></button>}>
                {financeHasData ? (
                  <>
                    <div className="finance-topline">
                      <div><small>Current balance</small><strong>{finance.currency} {financeSummary.currentBalance.toLocaleString()}</strong></div>
                      <div className="finance-chart" aria-label="Income trend">
                        {financeChart ? <svg viewBox="0 0 170 58" role="img" aria-label="Recorded financial trend"><path className="chart-fill" d={financeChart.areaPath} /><path className="chart-line" d={financeChart.linePath} /><circle cx={financeChart.last.x} cy={financeChart.last.y} r="3" /></svg> : <span className="finance-chart-empty">No trend data yet</span>}
                      </div>
                    </div>
                    <div className="finance-breakdown">
                      <span><i className="dot income" /> Income <b>{finance.currency} {financeSummary.income.toLocaleString()}</b></span>
                      <span><i className="dot expense" /> Expenses <b>{finance.currency} {financeSummary.expenses.toLocaleString()}</b></span>
                      <span><i className="dot savings" /> Savings <b>{finance.currency} {financeSummary.savings.toLocaleString()}</b></span>
                    </div>
                  </>
                ) : <div className="dashboard-empty"><span><Wallet size={20} /></span><p>No financial activity yet. Record an income or expense to see your overview.</p></div>}
              </Panel>

              <Panel {...widgetProps('notifications')} title="Important reminders" action={<button type="button" className="text-action" onClick={onOpenNotifications}>View all <ArrowRight size={14} /></button>}>
                {intelligence.notifications.length ? <div className="personal-widget-list">{[...intelligence.notifications].reverse().slice(0, 4).map((item) => <button type="button" key={item.id} onClick={onOpenNotifications}><strong>{item.title}</strong><small>{item.description}</small></button>)}</div> : <div className="dashboard-empty"><span><Bell size={18} /></span><p>No saved reminders yet.</p></div>}
              </Panel>

              <Panel {...widgetProps('notes')} title="Personal notes" action={<span className="widget-note-count">{personalization.notes.length}/100</span>}>
                <form className="personal-note-form" onSubmit={(event) => {
                  event.preventDefault();
                  const text = noteDraft.trim();
                  if (!text || personalization.notes.length >= 100) return;
                  onUpdatePersonalization({ ...personalization, notes: [{ id: `note-${Date.now()}`, text: text.slice(0, 2000), updatedAt: new Date().toISOString() }, ...personalization.notes].slice(0, 100) });
                  setNoteDraft('');
                }}><label className="sr-only" htmlFor="dashboard-note">Add a personal note</label><input id="dashboard-note" value={noteDraft} maxLength={2000} onChange={(event) => setNoteDraft(event.target.value)} placeholder="Capture a thought…" /><button type="submit" aria-label="Save personal note" disabled={!noteDraft.trim()}><Plus size={15} /></button></form>
                <div className="personal-widget-list">{personalization.notes.slice(0, 4).map((note) => <article key={note.id}><p>{note.text}</p><button type="button" onClick={() => onUpdatePersonalization({ ...personalization, notes: personalization.notes.filter((item) => item.id !== note.id) })} aria-label="Delete note"><X size={14} /></button></article>)}</div>
              </Panel>

              <Panel {...widgetProps('deadlines')} title="Upcoming deadlines" action={<button type="button" className="text-action" onClick={onOpenTasks}>Open tasks <ArrowRight size={14} /></button>}>
                {upcomingDeadlines.length ? <div className="personal-widget-list">{upcomingDeadlines.map((task) => <button type="button" key={task.id} onClick={onOpenTasks}><strong>{task.title}</strong><small>{getTaskDeadlineLabel(task, now)}</small></button>)}</div> : <p className="personalization-empty">No task deadlines in the next seven days.</p>}
              </Panel>

              <Panel {...widgetProps('weekly-performance')} title="Weekly performance" action={<button type="button" className="text-action" onClick={() => onSelectTab('Reports')}>Reports <ArrowRight size={14} /></button>}>
                <div className="personal-performance-stat"><strong>{taskCompletionsThisWeek}</strong><span>task completions recorded in the last seven days</span></div>
                <p className="personalization-empty">A completion count reflects tasks marked done in LifeOS, not time spent.</p>
              </Panel>

              <Panel {...widgetProps('quick-actions')} title="Quick actions">
                <div className="personal-quick-actions">{activeMode.quickActions.map((action) => <button type="button" key={action} onClick={() => quickActionClick(action)}>{quickActionIcon(action)}{action === 'create-task' ? 'Create task' : action === 'add-event' ? 'Add event' : action === 'record-expense' ? 'Record expense' : action === 'create-goal' ? 'Create goal' : action === 'record-habit' ? 'Record habit' : action === 'add-note' ? 'Create a note' : 'Open assistant'}</button>)}</div>
              </Panel>

              <Panel {...widgetProps('daily-briefing')} title="Daily briefing">
                <div className="daily-briefing-copy"><strong>{getKenyaGreeting(now)}, {getFirstName(userName)}.</strong><p>{dailyProgress.tasksDueToday} tasks are due today, {selectedDateEvents.length} calendar items are on your selected date, and {habits.length - completedHabitsToday} habits remain unchecked.</p></div>
              </Panel>

              <Panel {...widgetProps('recommendations')} title="Adaptive recommendations" action={<button type="button" className="text-action" onClick={() => onSelectTab('Settings')}>Personalise <ArrowRight size={14} /></button>}>
                {lifeInsights.length ? <div className="personal-widget-list">{lifeInsights.slice(0, 3).map((insight) => <article key={insight.id}><strong>{insight.title}</strong><small>{insight.explanation}</small></article>)}</div> : <p className="personalization-empty">No suggestions are available from your current records.</p>}
              </Panel>
            </div>
          ) : (
            <SelectedPage
              currentTab={currentTab}
              tasks={tasks}
              events={events}
              habits={habits}
              goals={goals}
              finance={finance}
              notificationCount={notificationCount}
              onSelectTab={onSelectTab}
              onToggleTask={onToggleTask}
              onToggleHabitToday={onToggleHabitToday}
              onOpenSearch={onOpenSearch}
              onOpenNotifications={onOpenNotifications}
              onOpenAssistant={onOpenAssistant}
              onOpenProfile={onOpenProfile}
              onOpenPremium={onOpenPremium}
              onOpenTasks={onOpenTasks}
              onOpenCalendar={onOpenCalendar}
              onOpenHabits={onOpenHabits}
              onOpenFinance={onOpenFinance}
              onOpenGoals={onOpenGoals}
              profile={profile}
              userName={userName}
              userEmail={userEmail}
              onRequestPasswordReset={onRequestPasswordReset}
              now={now}
              onUpdateProfile={onUpdateProfile}
              intelligence={intelligence}
              onUpdateIntelligence={onUpdateIntelligence}
              onPreviewAlarmSound={onPreviewAlarmSound}
              deviceSoundName={deviceSoundName}
              deviceSoundError={deviceSoundError}
              onSelectDeviceSound={onSelectDeviceSound}
              personalization={personalization}
              onUpdatePersonalization={onUpdatePersonalization}
              onExportWorkspace={onExportWorkspace}
              onClearOfflineCopy={onClearOfflineCopy}
              onDeleteAccount={onDeleteAccount}
              onSaveSettings={onSaveSettings}
              calendarDateKey={calendarDateKey}
              calendarView={calendarView}
              onShiftCalendar={shiftCalendar}
              onSelectCalendarView={setCalendarView}
              onSelectCalendarDate={setCalendarDateKey}
            />
          )}
        </div>
      </div>

      <footer className="lifeos-footer">
        © {new Date().getFullYear()} Nextmind Technologies. All rights reserved.
      </footer>
    </main>
  );
}
