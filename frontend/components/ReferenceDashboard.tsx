import type { ReactNode } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  BrainCircuit,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Flame,
  Goal,
  HelpCircle,
  LayoutDashboard,
  ListChecks,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Wallet,
} from 'lucide-react';
import { CalendarEvent, FinancialData, Goal as LifeGoal, Habit, LifeProfile, NavItem, Task } from '../types';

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
  onUpdateProfile: (profile: LifeProfile) => void;
}

const primaryNavigation: { name: NavItem; icon: typeof LayoutDashboard }[] = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Tasks', icon: ListChecks },
  { name: 'Calendar', icon: CalendarDays },
  { name: 'Habits', icon: Flame },
  { name: 'Finance', icon: Wallet },
  { name: 'Goals', icon: Target },
  { name: 'AI Assistant', icon: BrainCircuit },
  { name: 'Reports', icon: BarChart3 },
  { name: 'Settings', icon: Settings2 },
  { name: 'Help & Support', icon: HelpCircle },
];

function Panel({
  title,
  index,
  className = '',
  action,
  children,
}: {
  title: string;
  index: string;
  className?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`dashboard-panel ${className}`}>
      <div className="panel-heading">
        <h2><span>{index}.</span> {title}</h2>
        {action}
      </div>
      <div className="panel-content">{children}</div>
    </section>
  );
}

function MiniBars() {
  const bars = [42, 60, 49, 72, 55, 85, 67, 93, 62, 78, 100, 74];
  return (
    <div className="mini-bars" aria-label="Weekly productivity chart">
      {bars.map((height, index) => (
        <span key={index} style={{ height: `${height}%` }} />
      ))}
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
}: ReferenceDashboardProps) {
  const today = new Date();
  const title = currentTab === 'AI Assistant' ? 'AI Assistant' : currentTab;
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).getDay();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const calendarDays = Array.from({ length: 35 }, (_, index) => {
    const day = index - firstDay + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });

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
          <Panel title="Your task list" index="01" className="page-wide-panel">
            <div className="page-task-list">
              {tasks.map((task) => (
                <div className={`task-row ${task.completed ? 'is-complete' : ''}`} key={task.id}>
                  <button className={`task-check ${task.completed ? 'checked' : ''}`} onClick={() => onToggleTask(task.id)} aria-label={`${task.completed ? 'Mark incomplete' : 'Complete'} ${task.title}`}>
                    {task.completed && <Check size={11} />}
                  </button>
                  <button className="task-name" onClick={onOpenTasks}>{task.title}</button>
                  <span className={`priority-tag priority-${(task.priority || 'Normal').toLowerCase()}`}>{task.priority || 'Today'}</span>
                  {task.reminderEnabled && task.dueAt && (
                    <span className="task-reminder" title={`Ringtone reminder at ${new Date(task.dueAt).toLocaleString()}`}>
                      <Bell size={11} />
                      {new Date(task.dueAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </Panel>
        </>
      )}

      {currentTab === 'Calendar' && (
        <>
          <Panel title="Monthly schedule" index="01" className="page-calendar-panel">
            <div className="calendar-toolbar">
              <span className="month-label">{today.toLocaleString('en', { month: 'long' })} {today.getFullYear()}</span>
              <div><button onClick={onOpenCalendar} aria-label="Previous month"><ChevronLeft size={13} /></button><button onClick={onOpenCalendar} aria-label="Next month"><ChevronRight size={13} /></button></div>
              <span className="calendar-view-switch"><button className="chosen" onClick={onOpenCalendar}>Month</button><button onClick={onOpenCalendar}>Week</button><button onClick={onOpenCalendar}>Day</button></span>
            </div>
            <div className="page-month-grid">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span className="weekday" key={day}>{day}</span>)}
              {calendarDays.map((day, index) => <button key={index} className={`${day === today.getDate() ? 'today' : ''} ${day && [3, 8, 12, 17, 22, 27].includes(day) ? 'has-event' : ''}`} disabled={!day} onClick={onOpenCalendar}>{day || ''}</button>)}
            </div>
          </Panel>
          <Panel title="Upcoming events" index="02" className="page-side-panel">
            <div className="page-event-list">
              {events.map((event) => (
                <button className={`agenda-event event-${event.color}`} key={event.id} onClick={onOpenCalendar}>
                  <span className="agenda-icon"><CalendarDays size={15} /></span>
                  <span><b>{event.startTime} – {event.endTime}</b><small>{event.title}</small></span>
                </button>
              ))}
            </div>
          </Panel>
        </>
      )}

      {currentTab === 'Habits' && (
        <Panel title="Your habit tracker" index="01" className="page-wide-panel">
          <div className="page-habits-grid">
            {habits.map((habit, index) => (
              <button className="page-habit-card" key={habit.id} onClick={onOpenHabits}>
                <span className="ring" style={{ background: `conic-gradient(${['#00e7bd', '#ffbd35', '#ff7b37', '#a16bff'][index % 4]} ${habit.percentage}%, #1b2948 ${habit.percentage}% 100%)` }}><span>{habit.percentage}%</span></span>
                <b>{habit.name}</b><small>{habit.streakDays} day streak</small>
                <span className="goal-track"><i style={{ width: `${habit.percentage}%` }} /></span>
              </button>
            ))}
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
          <Panel title="Financial overview" index="01" className="page-wide-panel">
            <div className="page-finance">
              <div><small>Current balance</small><strong>{finance.currency} {finance.currentSavings}</strong><span>{finance.monthGrowth}</span></div>
              <div className="page-finance-chart"><svg viewBox="0 0 600 170" role="img" aria-label="Savings trend"><path className="chart-area" d="M5 145 L85 130 L155 137 L230 95 L300 109 L375 65 L445 78 L520 36 L595 12 L595 170 L5 170Z" /><path className="chart-line" d="M5 145 L85 130 L155 137 L230 95 L300 109 L375 65 L445 78 L520 36 L595 12" /><circle cx="595" cy="12" r="5" /></svg></div>
            </div>
          </Panel>
        </>
      )}

      {currentTab === 'Goals' && (
        <Panel title="Goals in progress" index="01" className="page-wide-panel">
          <div className="page-goals-grid">
            {goals.map((goal, index) => (
              <article className={`page-goal-card goal-tone-${index}`} key={goal.id}>
                <span className="goals-callout-icon"><Target size={25} /></span>
                <b>{goal.title}</b><strong>{goal.percentage}% complete</strong>
                <span className="goal-track"><i style={{ width: `${goal.percentage}%` }} /></span>
                <small>Keep going — your next milestone is in reach.</small>
              </article>
            ))}
            <button className="page-add-goal" onClick={() => onSelectTab('Goals')}><Plus size={21} /><b>Create a new goal</b><small>Turn an ambition into your next achievement.</small></button>
          </div>
        </Panel>
      )}

      {currentTab === 'Reports' && (
        <>
          <div className="page-summary">
            <div><small>Tasks completed</small><strong>{tasks.filter((task) => task.completed).length}</strong></div>
            <div><small>Habit consistency</small><strong>{habits.length ? Math.round(habits.reduce((sum, habit) => sum + habit.percentage, 0) / habits.length) : 0}%</strong></div>
            <div><small>Active goals</small><strong>{goals.length}</strong></div>
          </div>
          <Panel title="Productivity trend" index="01" className="page-wide-panel">
            <div className="page-report"><MiniBars /><div className="insight-note"><Sparkles size={18} /><span><b>Consistency is building momentum</b><small>Keep your routines steady to make progress across your goals.</small></span></div></div>
          </Panel>
        </>
      )}

      {currentTab === 'Settings' && (
        <Panel title="Personalise LifeOS" index="01" className="page-wide-panel">
          <div className="page-settings">
            <div className="settings-menu">
              {['Profile', 'Appearance', 'Notifications', 'Privacy & Security', 'Integrations', 'Advanced'].map((label, index) => (
                <button key={label} className={index === 0 ? 'selected' : ''} onClick={() => onSelectTab('Settings')}>
                  {index === 0 ? <Target /> : index === 1 ? <Sparkles /> : index === 2 ? <Bell /> : index === 3 ? <ShieldCheck /> : <Activity />}{label}
                </button>
              ))}
            </div>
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
                <label className="text-xs font-bold text-slate-600">Age range
                  <select name="ageRange" defaultValue={profile.ageRange} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Prefer not to say</option><option>Under 18</option><option>18-24</option><option>25-34</option><option>35-44</option><option>45-54</option><option>55+</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-600">Your role
                  <select name="role" defaultValue={profile.role} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Choose one</option><option>Student</option><option>Employee</option><option>Self-employed</option><option>Business owner</option><option>Parent or caregiver</option><option>Retired or exploring</option><option>Other</option>
                  </select>
                </label>
              </div>
              <label className="mt-3 block text-xs font-bold text-slate-600">Main goal
                <input name="primaryGoal" defaultValue={profile.primaryGoal} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2" />
              </label>
              <label className="mt-3 block text-xs font-bold text-slate-600">Biggest challenge
                <textarea name="biggestChallenge" defaultValue={profile.biggestChallenge} rows={2} className="mt-1 w-full resize-none rounded-lg border border-slate-200 px-3 py-2" />
              </label>
              <div className="mt-3">
                <span className="text-xs font-bold text-slate-600">Support areas</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {['Time management', 'Focus', 'Wellbeing', 'Money', 'Study', 'Career', 'Relationships'].map((area) => (
                    <label key={area} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs">
                      <input type="checkbox" name="supportAreas" value={area} defaultChecked={profile.supportAreas.includes(area)} className="mr-1.5" />{area}
                    </label>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-600">Typical day
                  <select name="dailyRhythm" defaultValue={profile.dailyRhythm} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"><option value="">Choose one</option><option>Mostly mornings</option><option>Mostly afternoons</option><option>Mostly evenings</option><option>Varies each day</option></select>
                </label>
                <label className="text-xs font-bold text-slate-600">Check-in
                  <select name="preferredCheckIn" defaultValue={profile.preferredCheckIn} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2"><option value="">Choose one</option><option>Daily</option><option>Every few days</option><option>Weekly</option></select>
                </label>
              </div>
              <button type="submit" className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white">Save profile</button>
            </form>
          </div>
        </Panel>
      )}

      {currentTab === 'AI Assistant' && (
        <Panel title="Your personal AI" index="01" className="page-wide-panel">
          <div className="page-ai">
            <span className="assistant-orb"><BrainCircuit size={44} /></span>
            <div><h2>Make a plan. Find your focus.</h2><p>Ask LifeOS AI to help organise your schedule, review a goal, or find a better next step.</p><button className="panel-action" onClick={onOpenAssistant}><Sparkles size={14} /> Start a conversation</button></div>
          </div>
        </Panel>
      )}

      {currentTab === 'Help & Support' && (
        <Panel title="How can we help?" index="01" className="page-wide-panel">
          <div className="page-help-grid">
            {[
              ['Getting started', 'Set up your dashboard and learn the basics.'],
              ['Tasks & calendar', 'Plan your time and keep your schedule organised.'],
              ['Habits & goals', 'Build routines and follow your progress.'],
              ['Contact support', 'Get help from the LifeOS support team.'],
            ].map(([label, description]) => <button key={label} onClick={onOpenAssistant}><HelpCircle size={20} /><b>{label}</b><small>{description}</small><ArrowRight size={14} /></button>)}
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
  onUpdateProfile,
}: ReferenceDashboardProps) {
  const today = new Date();
  const monthName = today.toLocaleString('en', { month: 'long' });
  const year = today.getFullYear();
  const firstDay = new Date(year, today.getMonth(), 1).getDay();
  const daysInMonth = new Date(year, today.getMonth() + 1, 0).getDate();
  const calendarDays = Array.from({ length: 35 }, (_, index) => {
    const day = index - firstDay + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });
  const completedTasks = tasks.filter((task) => task.completed).length;
  const upcomingEvents = events.slice(0, 3);
  return (
    <main className="lifeos-app">
      <header className="lifeos-header">
        <button
          className="brand-lockup"
          onClick={() => onSelectTab('Dashboard')}
          aria-label="LifeOS dashboard"
        >
          <span className="brand-mark"><BrainCircuit size={38} /></span>
          <span className="brand-copy">
            <strong>LifeOS</strong>
            <small>Your Life. Organised. Intelligent. Connected.</small>
          </span>
        </button>
        <p className="header-promise">
          An AI-Powered Personal Life Organiser
          <span>for a Smarter, More Productive You.</span>
        </p>
        <nav className="header-actions" aria-label="Life areas">
          <button onClick={() => onSelectTab('Tasks')} className={currentTab === 'Tasks' ? 'active' : ''}>
            <CalendarDays /><span>Plan</span>
          </button>
          <button onClick={() => onSelectTab('Habits')} className={currentTab === 'Habits' ? 'active' : ''}>
            <BriefcaseBusiness /><span>Organise</span>
          </button>
          <button onClick={() => onSelectTab('Goals')} className={currentTab === 'Goals' ? 'active' : ''}>
            <BarChart3 /><span>Achieve</span>
          </button>
          <button onClick={() => onSelectTab('Finance')} className={currentTab === 'Finance' ? 'active' : ''}>
            <CircleDollarSign /><span>Grow</span>
          </button>
        </nav>
      </header>

      <div className="lifeos-workspace">
        <nav className="main-menu" aria-label="Main menu">
          {primaryNavigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={currentTab === name ? 'active' : ''}
              onClick={() => onSelectTab(name)}
              aria-current={currentTab === name ? 'page' : undefined}
            >
              <Icon size={15} /><span>{name}</span>
            </button>
          ))}
        </nav>
        <div className="workspace-content">
          {currentTab === 'Dashboard' ? (
      <div className="dashboard-grid">
        <Panel title="Your Life at a Glance" index="1" className="widget-overview">
          <div className="overview-layout">
            <div className="overview-main">
              <div className="overview-welcome">
                <div>
                  <span className="eyebrow">Good morning, Brandy! <span aria-hidden="true">👋</span></span>
                  <p>Stay focused. You’re doing great!</p>
                </div>
                <div className="overview-actions">
                  <span className="date-pill">{today.toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  <button onClick={onOpenSearch} aria-label="Search LifeOS"><Search size={12} /></button>
                  <button onClick={onOpenNotifications} aria-label="Open notifications">
                    <Bell size={12} />{notificationCount > 0 && <i>{notificationCount}</i>}
                  </button>
                  <button className="overview-avatar" onClick={onOpenProfile} aria-label="Open profile">BO</button>
                </div>
              </div>
              <div className="overview-stats">
                <button onClick={onOpenTasks} className="stat-tile stat-blue">
                  <span><CheckCircle2 /> Tasks</span><strong>{tasks.length}</strong><small>{tasks.filter((task) => !task.completed).length} Overdue</small>
                </button>
                <button onClick={onOpenHabits} className="stat-tile stat-green">
                  <span><Activity /> Habits</span><strong>{habits.length}</strong><small>On Track</small>
                </button>
                <button onClick={() => onSelectTab('Goals')} className="stat-tile stat-purple">
                  <span><Goal /> Goals</span><strong>{goals.length}</strong><small>In Progress</small>
                </button>
                <button onClick={onOpenFinance} className="stat-tile stat-cyan">
                  <span><Wallet /> This Month</span><strong>92%</strong><small>Productivity</small>
                </button>
              </div>
              <div className="sunset-banner">
                <div><strong>Dream Big. Plan Well. Achieve More.</strong><span>Your next chapter starts today.</span></div>
                <button onClick={onOpenCalendar} aria-label="Open your upcoming events"><ArrowUpRight size={17} /></button>
              </div>
            </div>
          </div>
        </Panel>

        <Panel
          title="Manage Your Tasks"
          index="2"
          className="widget-tasks"
          action={<button className="panel-action" onClick={onOpenTasks}><Plus size={12} /> New Task</button>}
        >
          <div className="task-toolbar">
            <button className="filter-active">All ({tasks.length})</button>
            <button onClick={onOpenTasks}>Today ({tasks.filter((task) => !task.completed).length})</button>
            <button onClick={onOpenTasks}>Upcoming</button>
            <button onClick={onOpenTasks}>Completed ({completedTasks})</button>
          </div>
          <div className="task-list">
            {tasks.slice(0, 5).map((task) => (
              <div className={`task-row ${task.completed ? 'is-complete' : ''}`} key={task.id}>
                <button className={`task-check ${task.completed ? 'checked' : ''}`} onClick={() => onToggleTask(task.id)} aria-label={`${task.completed ? 'Mark incomplete' : 'Complete'} ${task.title}`}>
                  {task.completed && <Check size={11} />}
                </button>
                <button className="task-name" onClick={onOpenTasks}>{task.title}</button>
                <span className={`priority-tag priority-${(task.priority || 'Normal').toLowerCase()}`}>{task.priority || 'Today'}</span>
                {task.reminderEnabled && task.dueAt && (
                  <span className="task-reminder" title={`Ringtone reminder at ${new Date(task.dueAt).toLocaleString()}`}>
                    <Bell size={11} />
                    {new Date(task.dueAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                  </span>
                )}
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="Your Schedule"
          index="3"
          className="widget-calendar"
          action={<button className="text-action" onClick={onOpenCalendar}>View All <ArrowRight size={12} /></button>}
        >
          <div className="calendar-toolbar">
            <span className="month-label">{monthName} {year}</span>
            <div><button onClick={onOpenCalendar} aria-label="Previous month"><ChevronLeft size={13} /></button><button onClick={onOpenCalendar} aria-label="Next month"><ChevronRight size={13} /></button></div>
            <span className="calendar-view-switch"><button className="chosen" onClick={onOpenCalendar}>Month</button><button onClick={onOpenCalendar}>Week</button><button onClick={onOpenCalendar}>Day</button></span>
          </div>
          <div className="calendar-body">
            <div className="month-grid">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span className="weekday" key={day}>{day}</span>)}
              {calendarDays.map((day, index) => (
                <button
                  key={index}
                  className={`${day === today.getDate() ? 'today' : ''} ${day && [3, 8, 12, 17, 22, 27].includes(day) ? 'has-event' : ''}`}
                  disabled={!day}
                  onClick={onOpenCalendar}
                >
                  {day || ''}
                </button>
              ))}
            </div>
            <div className="agenda-list">
              <div className="agenda-heading">Events Today <button onClick={onOpenCalendar}>View All</button></div>
              {upcomingEvents.map((event) => (
                <button className={`agenda-event event-${event.color}`} key={event.id} onClick={onOpenCalendar}>
                  <span className="agenda-icon"><CalendarDays size={13} /></span>
                  <span><b>{event.startTime}</b><small>{event.title}</small></span>
                </button>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="Build Better Habits" index="4" className="widget-habits" action={<button className="panel-action" onClick={onOpenHabits}><Plus size={12} /> Add Habit</button>}>
          <div className="habit-rings">
            {habits.slice(0, 3).map((habit, index) => (
              <button className="habit-ring" key={habit.id} onClick={onOpenHabits}>
                <span className="ring" style={{ background: `conic-gradient(${['#00e7bd', '#ffbd35', '#ff7b37'][index % 3]} ${habit.percentage}%, #1b2948 ${habit.percentage}% 100%)` }}>
                  <span>{habit.percentage}%</span>
                </span>
                <b>{['Daily', 'Weekly', 'Monthly'][index]}</b>
              </button>
            ))}
          </div>
          <div className="habit-checklist">
            {habits.slice(0, 4).map((habit) => (
              <button key={habit.id} className="habit-check-row" onClick={onOpenHabits}>
                <span className={habit.completedToday ? 'habit-check done' : 'habit-check'}>{habit.completedToday && <Check size={10} />}</span>
                <span>{habit.name}</span><small>{habit.completedToday ? 'Today' : `${habit.streakDays} day streak`}</small>
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Track Your Money" index="5" className="widget-finance" action={<button className="text-action" onClick={onOpenFinance}>Reports <ArrowRight size={12} /></button>}>
          <div className="finance-topline">
            <div><small>Total Balance</small><strong>{finance.currency} {finance.income}</strong><span><ArrowUpRight size={11} /> {finance.monthGrowth}</span></div>
            <div className="finance-chart" aria-label="Income trend">
              <svg viewBox="0 0 170 58" role="img"><path className="chart-fill" d="M4 48 L28 42 L48 45 L72 30 L94 35 L118 19 L141 25 L164 8 L164 58 L4 58Z" /><path className="chart-line" d="M4 48 L28 42 L48 45 L72 30 L94 35 L118 19 L141 25 L164 8" /><circle cx="164" cy="8" r="3" /></svg>
            </div>
          </div>
          <div className="finance-breakdown">
            <span><i className="dot income" /> Income <b>{finance.currency} {finance.income}</b></span>
            <span><i className="dot expense" /> Expenses <b>{finance.currency} {finance.expenses}</b></span>
            <span><i className="dot savings" /> Savings <b>{finance.currency} {finance.savings}</b></span>
          </div>
          <div className="transaction-line"><Clock3 size={12} /> Recent transactions <button onClick={onOpenFinance}>View all</button></div>
        </Panel>

        <Panel title="Set and Achieve Goals" index="6" className="widget-goals" action={<button className="panel-action" onClick={() => onSelectTab('Goals')}><Plus size={12} /> New Goal</button>}>
          <div className="goals-callout"><span><Target size={31} /></span><div><b>Turn Your Dreams</b><strong>Into Achievements</strong></div></div>
          <div className="goal-cards">
            {goals.slice(0, 3).map((goal, index) => (
              <button className={`goal-card goal-tone-${index}`} key={goal.id} onClick={() => onSelectTab('Goals')}>
                <b>{goal.title}</b><strong>{goal.percentage}%</strong><small>On track · Keep going</small>
                <span className="goal-track"><i style={{ width: `${goal.percentage}%` }} /></span>
              </button>
            ))}
          </div>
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
              onUpdateProfile={onUpdateProfile}
            />
          )}
        </div>
      </div>

    </main>
  );
}
