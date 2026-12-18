import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  BrainCircuit,
  CalendarPlus,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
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
} from 'lucide-react';
import { CalendarEvent, FinancialData, Goal as LifeGoal, Habit, LifeProfile, NavItem, Task } from '../types';
import { LifeOSLogo } from './LifeOSLogo';
import { formatKenyaDate, formatKenyaTime, getKenyaDateKey, getKenyaGreeting, getKenyaTimeParts } from '../kenyaTime';
import { getFirstName, getInitials } from '../userDisplay';
import { getDailyProgress, getPriorityTasks } from '../dashboardMetrics';

type CalendarView = 'month' | 'week' | 'day';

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
  onUpdateProfile: (profile: LifeProfile) => void;
  isDashboardLoading: boolean;
  isOnline: boolean;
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

function getCalendarDays(date: Date): Array<number | null> {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const totalDays = firstDay + daysInMonth;
  const visibleDays = Math.ceil(totalDays / 7) * 7;
  return Array.from({ length: visibleDays }, (_, index) => {
    const day = index - firstDay + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });
}

function getEventDays(events: CalendarEvent[], year: number, month: number): Set<number> {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  return new Set(events.flatMap((event) => {
    const date = event.date?.slice(0, 10);
    if (!date?.startsWith(monthPrefix)) return [];
    const day = Number(date.slice(8, 10));
    return Number.isInteger(day) && day > 0 ? [day] : [];
  }));
}

function getEventsOnDate(events: CalendarEvent[], dateKey: string): CalendarEvent[] {
  return events
    .filter((event) => event.date?.slice(0, 10) === dateKey)
    .sort((left, right) => left.startTime.localeCompare(right.startTime));
}

function getTaskDeadlineLabel(task: Task, now: Date): string {
  if (!task.dueAt) return task.priority === 'High' ? 'High priority' : 'No deadline';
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
  return finance.chartPoints.length > 0
    || [finance.currentSavings, finance.income, finance.expenses, finance.savings]
      .some((value) => Number(value.replace(/,/g, '')) !== 0);
}

function Panel({
  title,
  className = '',
  action,
  children,
}: {
  title: string;
  className?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`dashboard-panel ${className}`}>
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
  todayKey,
  onSelectDate,
}: {
  dateKey: string;
  view: CalendarView;
  events: CalendarEvent[];
  todayKey: string;
  onSelectDate: (dateKey: string) => void;
}) {
  const date = getDateFromKey(dateKey);
  const { year, month } = getKenyaTimeParts(date);
  const days = getCalendarDays(date);
  const eventDays = getEventDays(events, year, month);

  if (view === 'day') {
    const dayEvents = getEventsOnDate(events, dateKey);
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
        {getWeekDateKeys(dateKey).map((dayKey) => {
          const dayDate = getDateFromKey(dayKey);
          const dayEvents = getEventsOnDate(events, dayKey);
          const selected = dayKey === dateKey;
          return (
            <button
              type="button"
              key={dayKey}
              className={selected ? 'selected' : dayKey === todayKey ? 'today' : ''}
              aria-pressed={selected}
              onClick={() => onSelectDate(dayKey)}
            >
              <span>{new Intl.DateTimeFormat('en-KE', { timeZone: 'Africa/Nairobi', weekday: 'short' }).format(dayDate)}</span>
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
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span className="weekday" key={day}>{day}</span>)}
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
  onOpenTasks,
  onOpenCalendar,
  onOpenHabits,
  onOpenFinance,
  onOpenGoals,
  onOpenAssistant,
  profile,
  onUpdateProfile,
  now,
  calendarDateKey,
  calendarView,
  onShiftCalendar,
  onSelectCalendarView,
  onSelectCalendarDate,
}: Omit<ReferenceDashboardProps, 'isDashboardLoading' | 'isOnline'> & {
  now: Date;
  calendarDateKey: string;
  calendarView: CalendarView;
  onShiftCalendar: (amount: number) => void;
  onSelectCalendarView: (view: CalendarView) => void;
  onSelectCalendarDate: (dateKey: string) => void;
}) {
  const calendarDate = getDateFromKey(calendarDateKey);
  const { year, month } = getKenyaTimeParts(calendarDate);
  const monthName = new Intl.DateTimeFormat('en-KE', { timeZone: 'Africa/Nairobi', month: 'long' }).format(calendarDate);
  const financeHasData = hasFinanceData(finance);
  const financeChart = getFinanceChart(finance.chartPoints, 600, 170);
  const selectedDateEvents = getEventsOnDate(events, calendarDateKey);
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

      {currentTab === 'Tasks' && (
        <>
          <div className="page-summary">
            <div><small>Total tasks</small><strong>{tasks.length}</strong></div>
            <div><small>Completed</small><strong>{tasks.filter((task) => task.completed).length}</strong></div>
            <div><small>In progress</small><strong>{tasks.filter((task) => !task.completed).length}</strong></div>
          </div>
          <Panel title="Your task list" className="page-wide-panel">
            <div className="page-task-list">
            {tasks.length ? tasks.map((task) => (
                <div className={`task-row ${task.completed ? 'is-complete' : ''}`} key={task.id}>
                  <button className={`task-check ${task.completed ? 'checked' : ''}`} onClick={() => onToggleTask(task.id)} aria-label={`${task.completed ? 'Mark incomplete' : 'Complete'} ${task.title}`}>
                    {task.completed && <Check size={11} />}
                  </button>
                  <button className="task-name" onClick={onOpenTasks}>{task.title}</button>
                  <span className={`priority-tag priority-${(task.priority || 'Normal').toLowerCase()}`}>{task.priority || 'Today'}</span>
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
            <CalendarDateSelector dateKey={calendarDateKey} view={calendarView} events={events} todayKey={getKenyaDateKey(now)} onSelectDate={onSelectCalendarDate} />
          </Panel>
          <Panel title={`Events on ${formatKenyaDate(calendarDate)}`} className="page-side-panel">
            <div className="page-event-list">
              {selectedDateEvents.length ? selectedDateEvents.map((event) => (
                <button className={`agenda-event event-${event.color}`} key={event.id} onClick={onOpenCalendar}>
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
              <button className="page-habit-card" key={habit.id} onClick={onOpenHabits}>
                <span className="ring" style={{ background: `conic-gradient(${['#00e7bd', '#ffbd35', '#ff7b37', '#a16bff'][index % 4]} ${habit.percentage}%, #1b2948 ${habit.percentage}% 100%)` }}><span>{habit.percentage}%</span></span>
                <b>{habit.name}</b><small>{habit.streakDays} day streak</small>
                <span className="goal-track"><i style={{ width: `${habit.percentage}%` }} /></span>
              </button>
            )) : <p className="empty-state">No habits yet. Add a habit to start tracking your routine.</p>}
          </div>
        </Panel>
      )}

      {currentTab === 'Finance' && (
        <>
          <div className="page-summary">
            <div><small>Total income</small><strong>{finance.currency} {finance.income}</strong></div>
            <div><small>Expenses</small><strong>{finance.currency} {finance.expenses}</strong></div>
            <div><small>Savings</small><strong>{finance.currency} {finance.savings}</strong></div>
          </div>
          <Panel title="Financial overview" className="page-wide-panel">
            <div className="page-finance">
              <div><small>Current balance</small><strong>{finance.currency} {finance.currentSavings}</strong><span>{financeHasData ? finance.monthGrowth : 'No financial activity yet'}</span></div>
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
                <b>{goal.title}</b><strong>{goal.percentage}% complete</strong>
                <span className="goal-track"><i style={{ width: `${goal.percentage}%` }} /></span>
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
            <div><small>Tasks completed</small><strong>{tasks.filter((task) => task.completed).length}</strong></div>
            <div><small>Habit consistency</small><strong>{habits.length ? `${Math.round(habits.reduce((sum, habit) => sum + habit.percentage, 0) / habits.length)}%` : '—'}</strong></div>
            <div><small>Active goals</small><strong>{goals.length}</strong></div>
          </div>
          <Panel title="Progress history" className="page-wide-panel">
            <p className="empty-state">LifeOS will show progress history here as you record activity over time.</p>
          </Panel>
        </>
      )}

      {currentTab === 'Settings' && (
        <Panel title="Personalise LifeOS" className="page-wide-panel">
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
                const form = new FormData(event.currentTarget);
                onUpdateProfile({
                  ...profile,
                  primaryGoal: String(form.get('primaryGoal') ?? ''),
                  biggestChallenge: String(form.get('biggestChallenge') ?? ''),
                  role: String(form.get('role') ?? ''),
                  ageRange: String(form.get('ageRange') ?? ''),
                  dailyRhythm: String(form.get('dailyRhythm') ?? ''),
                  preferredCheckIn: String(form.get('preferredCheckIn') ?? ''),
                  onboardingComplete: true,
                  supportAreas: form.getAll('supportAreas').map(String),
                });
              }}
            >
              <h3>Personal profile</h3>
              <p>Update the answers LifeOS uses to personalise your recommendations.</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-200">Age range
                  <select name="ageRange" defaultValue={profile.ageRange} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Prefer not to say</option><option>Under 18</option><option>18-24</option><option>25-34</option><option>35-44</option><option>45-54</option><option>55+</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-200">Your role
                  <select name="role" defaultValue={profile.role} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Choose one</option><option>Student</option><option>Employee</option><option>Self-employed</option><option>Business owner</option><option>Parent or caregiver</option><option>Retired or exploring</option><option>Other</option>
                  </select>
                </label>
              </div>
              <label className="mt-3 block text-xs font-bold text-slate-200">Main goal
                <input name="primaryGoal" defaultValue={profile.primaryGoal} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
              </label>
              <label className="mt-3 block text-xs font-bold text-slate-200">Biggest challenge
                <textarea name="biggestChallenge" defaultValue={profile.biggestChallenge} rows={2} className="mt-1 w-full resize-none rounded-lg border border-slate-200 px-3 py-2" />
              </label>
              <div className="mt-3">
                <span className="text-xs font-bold text-slate-200">Support areas</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {['Time management', 'Focus', 'Wellbeing', 'Money', 'Study', 'Career', 'Relationships'].map((area) => (
                    <label key={area} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs">
                      <input type="checkbox" name="supportAreas" value={area} defaultChecked={profile.supportAreas.includes(area)} className="mr-1.5" />{area}
                    </label>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-200">Typical day
                  <select name="dailyRhythm" defaultValue={profile.dailyRhythm} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"><option value="">Choose one</option><option>Mostly mornings</option><option>Mostly afternoons</option><option>Mostly evenings</option><option>Varies each day</option></select>
                </label>
                <label className="text-xs font-bold text-slate-200">Check-in
                  <select name="preferredCheckIn" defaultValue={profile.preferredCheckIn} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"><option value="">Choose one</option><option>Daily</option><option>Every few days</option><option>Weekly</option></select>
                </label>
              </div>
              <button type="submit" className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white">Save profile</button>
            </form>
          </div>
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
  isDashboardLoading,
  isOnline,
}: ReferenceDashboardProps) {
  const [now, setNow] = useState(() => new Date());
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [calendarDateKey, setCalendarDateKey] = useState(() => getKenyaDateKey(new Date()));
  const [calendarView, setCalendarView] = useState<CalendarView>('month');
  const menuRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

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
  const calendarDate = getDateFromKey(calendarDateKey);
  const monthName = new Intl.DateTimeFormat('en-KE', { timeZone: 'Africa/Nairobi', month: 'long' }).format(calendarDate);
  const selectedDateEvents = getEventsOnDate(events, calendarDateKey);
  const completedTasks = tasks.filter((task) => task.completed).length;
  const openTasks = tasks.length - completedTasks;
  const dailyProgress = getDailyProgress(tasks, habits, now);
  const priorityTasks = getPriorityTasks(tasks, now, 5);
  const completedHabitsToday = habits.filter((habit) => habit.completedToday).length;
  const averageGoalProgress = goals.length
    ? Math.round(goals.reduce((sum, goal) => sum + goal.percentage, 0) / goals.length)
    : null;
  const financeHasData = hasFinanceData(finance);
  const financeChart = getFinanceChart(finance.chartPoints, 170, 58);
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
        </div>
        <div className="header-actions" role="group" aria-label="Workspace actions">
          <span className={`connection-status ${isOnline ? 'online' : 'offline'}`} role="status">
            <i aria-hidden="true" />{isOnline ? 'Online' : 'Offline'}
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
            {navigationGroups.map(({ label, items }) => (
              <div className="nav-group" key={label}>
                <span className="nav-group-label">{label}</span>
                {items.map(({ name, icon: Icon }) => (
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
              <Panel title="Your day, at a glance" className="widget-overview">
                <div className="dashboard-welcome">
                  <div>
                    <span className="eyebrow">{getKenyaGreeting(now)}, {getFirstName(userName)}.</span>
                    <p>A clear view of what matters, based on your workspace.</p>
                  </div>
                  <div className="dashboard-primary-actions">
                    <button type="button" className="primary-action" onClick={onOpenTasks}><Plus size={16} /> Add a task</button>
                    <button type="button" onClick={onOpenCalendar}><CalendarPlus size={16} /> Plan an event</button>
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

              <Panel title="Today's progress" className="widget-progress">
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

              <Panel title="Your priorities" className="widget-tasks" action={<button type="button" className="panel-action" onClick={onOpenTasks}><Plus size={14} /> New task</button>}>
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

              <Panel title="Your schedule" className="widget-calendar" action={<button type="button" className="text-action" onClick={onOpenCalendar}>Open calendar <ArrowRight size={14} /></button>}>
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
                <CalendarDateSelector dateKey={calendarDateKey} view={calendarView} events={events} todayKey={todayKey} onSelectDate={setCalendarDateKey} />
                <div className="dashboard-agenda">
                  <h3>Events · {formatKenyaDate(calendarDate)}</h3>
                  {selectedDateEvents.length ? selectedDateEvents.map((event) => (
                    <button type="button" className={`agenda-event event-${event.color}`} key={event.id} onClick={onOpenCalendar}>
                      <span className="agenda-icon"><CalendarDays size={15} /></span>
                      <span><b>{event.startTime} – {event.endTime}</b><small>{event.title}</small></span>
                    </button>
                  )) : <p className="empty-state">No events scheduled for this date.</p>}
                </div>
              </Panel>

              <Panel title="Habits" className="widget-habits" action={<button type="button" className="panel-action" onClick={onOpenHabits}><Plus size={14} /> Add habit</button>}>
                {habits.length ? (
                  <div className="dashboard-habit-list">
                    {habits.slice(0, 4).map((habit) => (
                      <button type="button" key={habit.id} className="dashboard-habit-row" onClick={onOpenHabits}>
                        <span className={habit.completedToday ? 'habit-check done' : 'habit-check'}>{habit.completedToday && <Check size={11} />}</span>
                        <span><strong>{habit.name}</strong><small>{habit.streakDays} day streak</small></span>
                        <b>{habit.percentage}%</b>
                      </button>
                    ))}
                  </div>
                ) : <div className="dashboard-empty"><span><Flame size={20} /></span><p>No habits tracked yet. Start with one small routine.</p></div>}
              </Panel>

              <Panel title="Goals" className="widget-goals" action={<button type="button" className="panel-action" onClick={onOpenGoals}><Plus size={14} /> Add goal</button>}>
                {goals.length ? (
                  <div className="dashboard-goal-list">
                    {goals.slice(0, 4).map((goal) => (
                      <button type="button" className="dashboard-goal-row" key={goal.id} onClick={onOpenGoals}>
                        <span><strong>{goal.title}</strong><small>{goal.targetDate ? `Target ${formatKenyaDate(new Date(goal.targetDate))}` : 'No target date set'}</small></span>
                        <b>{goal.percentage}%</b>
                        <span className="goal-track"><i style={{ width: `${Math.max(0, Math.min(100, goal.percentage))}%` }} /></span>
                      </button>
                    ))}
                  </div>
                ) : <div className="dashboard-empty"><span><Target size={20} /></span><p>No goals yet. Create one when you are ready to define a milestone.</p></div>}
              </Panel>

              <Panel title="Money overview" className="widget-finance" action={<button type="button" className="text-action" onClick={onOpenFinance}>Open finances <ArrowRight size={14} /></button>}>
                {financeHasData ? (
                  <>
                    <div className="finance-topline">
                      <div><small>Current balance</small><strong>{finance.currency} {finance.currentSavings}</strong></div>
                      <div className="finance-chart" aria-label="Income trend">
                        {financeChart ? <svg viewBox="0 0 170 58" role="img" aria-label="Recorded financial trend"><path className="chart-fill" d={financeChart.areaPath} /><path className="chart-line" d={financeChart.linePath} /><circle cx={financeChart.last.x} cy={financeChart.last.y} r="3" /></svg> : <span className="finance-chart-empty">No trend data yet</span>}
                      </div>
                    </div>
                    <div className="finance-breakdown">
                      <span><i className="dot income" /> Income <b>{finance.currency} {finance.income}</b></span>
                      <span><i className="dot expense" /> Expenses <b>{finance.currency} {finance.expenses}</b></span>
                      <span><i className="dot savings" /> Savings <b>{finance.currency} {finance.savings}</b></span>
                    </div>
                  </>
                ) : <div className="dashboard-empty"><span><Wallet size={20} /></span><p>No financial activity yet. Record an income or expense to see your overview.</p></div>}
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
              now={now}
              onUpdateProfile={onUpdateProfile}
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
