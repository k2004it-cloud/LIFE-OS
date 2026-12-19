import { useCallback, useEffect, useRef, useState } from 'react';
import { ReferenceDashboard } from './components/ReferenceDashboard';
import { ExploreAIModal } from './components/ExploreAIModal';
import { NotificationsModal } from './components/NotificationsModal';
import { PremiumModal } from './components/PremiumModal';
import { SearchModal } from './components/SearchModal';
import { ModalType, ViewAllModal } from './components/ViewAllModal';
import { createDefaultIntelligenceSettings, createDefaultPersonalization, createEmptyFinance, createEmptyProfile } from './data/emptyState';
import { ActivityEvent, AutomationExecution, CalendarEvent, FinancialData, Goal, Habit, IntelligenceSettings, LifeNotification, LifeProfile, NavItem, PersonalizationSettings, Task } from './types';
import { AuthModal } from './components/AuthModal';
import { InstallPwaButton } from './components/InstallPwaButton';
import { getKenyaClockKey, getKenyaDateKey, setWorkspaceTimePreferences } from './kenyaTime';
import { getAutomationCandidates, getDueWorkflowReminders } from './data/automation';
import { doesRecurrenceOccurOnDate, getGoalProgress, getHabitAnalytics, getTaskDueAtOnDate, isTaskCompletedOnDate } from './data/moduleMetrics';
import {
  AuthUser,
  RegistrationResult,
  getState,
  WorkspaceConflictError,
  getStoredAuth,
  deleteAccount as deleteLifeOSAccount,
  login,
  logout,
  register,
  saveState,
} from './api';

function playUrgentRingtone(audioContext: AudioContext) {
  const now = audioContext.currentTime;
  const tones = [
    { frequency: 880, start: 0 },
    { frequency: 660, start: 0.24 },
    { frequency: 880, start: 0.58 },
    { frequency: 880, start: 0.98 },
    { frequency: 660, start: 1.22 },
    { frequency: 880, start: 1.56 },
  ];

  tones.forEach(({ frequency, start }) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const toneStart = now + start;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, toneStart);
    gain.gain.setValueAtTime(0.0001, toneStart);
    gain.gain.exponentialRampToValueAtTime(0.16, toneStart + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, toneStart + 0.2);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(toneStart);
    oscillator.stop(toneStart + 0.21);
  });
}

export default function App() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isLoadingState, setIsLoadingState] = useState(false);
  const [isOnline, setIsOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine);
  const [persistenceError, setPersistenceError] = useState('');
  const [currentTab, setCurrentTab] = useState<NavItem>('Dashboard');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [finance, setFinance] = useState<FinancialData>(createEmptyFinance);
  const [profile, setProfile] = useState<LifeProfile>(createEmptyProfile);
  const [intelligence, setIntelligence] = useState<IntelligenceSettings>(createDefaultIntelligenceSettings);
  const [personalization, setPersonalization] = useState<PersonalizationSettings>(createDefaultPersonalization);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isExploreAIOpen, setIsExploreAIOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [viewAllModalType, setViewAllModalType] = useState<ModalType>(null);
  const [activeReminderTask, setActiveReminderTask] = useState<Task | null>(null);
  const [activeEventReminder, setActiveEventReminder] = useState<CalendarEvent | null>(null);
  const [taskActionMessage, setTaskActionMessage] = useState('');
  const audioContextRef = useRef<AudioContext | null>(null);
  const alertedTaskIdsRef = useRef(new Set<string>());
  const alertedEventOccurrencesRef = useRef(new Set<string>());
  const processedAutomationKeysRef = useRef(new Set<string>());
  const notificationKeysRef = useRef(new Set<string>());
  const workspaceRevisionRef = useRef<string | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const saveGenerationRef = useRef(0);
  const [hasSyncConflict, setHasSyncConflict] = useState(false);

  useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  const resetWorkspace = () => {
    saveGenerationRef.current += 1;
    setTasks([]);
    setEvents([]);
    setHabits([]);
    setGoals([]);
    setFinance(createEmptyFinance());
    setProfile(createEmptyProfile());
    setIntelligence(createDefaultIntelligenceSettings());
    setPersonalization(createDefaultPersonalization());
    alertedTaskIdsRef.current.clear();
    alertedEventOccurrencesRef.current.clear();
    processedAutomationKeysRef.current.clear();
    notificationKeysRef.current.clear();
  };

  useEffect(() => {
    let cancelled = false;
    getStoredAuth()
      .then((auth) => {
        if (cancelled || !auth) return;
        setIsLoadingState(true);
        setAuthToken(auth.token);
        setAuthUser(auth.user);
      })
      .catch((error: unknown) => {
        if (!cancelled) setPersistenceError(error instanceof Error ? error.message : 'Unable to connect to Supabase.');
      })
      .finally(() => {
        if (!cancelled) setIsAuthReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    setIsLoadingState(true);
    getState(authToken)
      .then(({ state, revision }) => {
        if (cancelled) return;
        workspaceRevisionRef.current = revision;
        setHasSyncConflict(false);
        setTasks(state.tasks);
        setEvents(state.events);
        setHabits(state.habits);
        setGoals(state.goals);
        setFinance(state.finance);
        if (state.profile) setProfile(state.profile);
        setIntelligence(state.intelligence ?? createDefaultIntelligenceSettings());
        setPersonalization(state.personalization ?? createDefaultPersonalization());
        setCurrentTab(state.personalization?.general.landingPage ?? 'Dashboard');
        notificationKeysRef.current = new Set((state.intelligence?.notifications ?? []).map((item) => item.sourceKey));
        processedAutomationKeysRef.current = new Set((state.intelligence?.automationHistory ?? []).map((item) => item.sourceKey));
        setPersistenceError('');
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          resetWorkspace();
          setAuthToken(null);
          setAuthUser(null);
          setPersistenceError(error instanceof Error ? error.message : 'Unable to restore your workspace.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingState(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  useEffect(() => {
    if (!authToken || isLoadingState || !isOnline || hasSyncConflict) return;
    const saveGeneration = saveGenerationRef.current;
    const timeout = window.setTimeout(() => {
      saveQueueRef.current = saveQueueRef.current.then(async () => {
        if (saveGeneration !== saveGenerationRef.current) return;
        try {
          const revision = await saveState(authToken, { tasks, events, habits, goals, finance, profile, intelligence, personalization }, workspaceRevisionRef.current);
          workspaceRevisionRef.current = revision;
          setPersistenceError('');
        } catch (error) {
          if (error instanceof WorkspaceConflictError) setHasSyncConflict(true);
          setPersistenceError(error instanceof Error ? error.message : 'Unable to save changes.');
        }
      });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [authToken, isLoadingState, isOnline, hasSyncConflict, tasks, events, habits, goals, finance, profile, intelligence, personalization]);

  const reloadLatestWorkspace = () => {
    if (!authToken) return;
    setIsLoadingState(true);
    saveGenerationRef.current += 1;
    void saveQueueRef.current.then(() => getState(authToken)).then(({ state, revision }) => {
      workspaceRevisionRef.current = revision;
      setTasks(state.tasks); setEvents(state.events); setHabits(state.habits); setGoals(state.goals); setFinance(state.finance);
      setProfile(state.profile); setIntelligence(state.intelligence); setPersonalization(state.personalization);
      setHasSyncConflict(false); setPersistenceError('');
    }).catch((error: unknown) => setPersistenceError(error instanceof Error ? error.message : 'Unable to reload the latest workspace.'))
      .finally(() => setIsLoadingState(false));
  };

  useEffect(() => {
    const { theme } = personalization;
    document.documentElement.dataset.lifeosTheme = theme.mode;
    document.documentElement.dataset.lifeosBackground = theme.background;
    document.documentElement.dataset.lifeosDensity = theme.density;
    document.documentElement.dataset.lifeosTextSize = theme.textSize;
    document.documentElement.dataset.lifeosAnimations = theme.animations ? 'on' : 'off';
    document.documentElement.style.setProperty('--lifeos-accent', theme.accentColor);
  }, [personalization.theme]);

  useEffect(() => setWorkspaceTimePreferences(personalization.general), [personalization.general.timeZone, personalization.general.dateFormat, personalization.general.timeFormat]);

  const addNotification = useCallback((notification: Omit<LifeNotification, 'id' | 'createdAt'>) => {
    if (!intelligence.notificationCategories[notification.category] || notificationKeysRef.current.has(notification.sourceKey)) return;
    notificationKeysRef.current.add(notification.sourceKey);
    const createdAt = new Date().toISOString();
    setIntelligence((previous) => ({
      ...previous,
      notifications: previous.notifications.some((item) => item.sourceKey === notification.sourceKey)
        ? previous.notifications
        : [...previous.notifications, { ...notification, id: `notification-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt }].slice(-200),
    }));
    if (intelligence.browserNotifications && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification(notification.title, { body: notification.description, tag: notification.sourceKey }); } catch { /* In-app history remains available. */ }
    }
  }, [intelligence.browserNotifications, intelligence.notificationCategories]);

  const markAllNotificationsRead = () => {
    const readAt = new Date().toISOString();
    setIntelligence((previous) => ({ ...previous, notifications: previous.notifications.map((item) => item.readAt ? item : { ...item, readAt }) }));
  };

  const unreadNotifications = intelligence.notifications.filter((item) => !item.readAt).length;

  useEffect(() => {
    const checkUrgentReminders = () => {
      if (activeReminderTask) return;

      const now = Date.now();
      const taskToRemind = tasks.find((task) => {
        const today = getKenyaDateKey();
        const recurring = Boolean(task.recurrence && task.recurrence !== 'none');
        const reminderId = `${task.id}:${recurring ? today : 'once'}`;
        if (
          isTaskCompletedOnDate(task, today) ||
          (task.priority !== 'High' && task.priority !== 'Urgent') ||
          !task.reminderEnabled ||
          !task.dueAt ||
          alertedTaskIdsRef.current.has(reminderId)
        ) {
          return false;
        }

        const dueAt = recurring
          ? getTaskDueAtOnDate(task, today)?.getTime()
          : Date.parse(task.dueAt);
        return dueAt !== undefined && Number.isFinite(dueAt) && dueAt <= now;
      });

      if (!taskToRemind) return;

      const recurring = Boolean(taskToRemind.recurrence && taskToRemind.recurrence !== 'none');
      const reminderId = `${taskToRemind.id}:${recurring ? getKenyaDateKey() : 'once'}`;
      alertedTaskIdsRef.current.add(reminderId);
      setActiveReminderTask(taskToRemind);

      const audioContext = audioContextRef.current;
      if (audioContext?.state === 'running') {
        playUrgentRingtone(audioContext);
      } else if (audioContext?.state === 'suspended') {
        void audioContext
          .resume()
          .then(() => playUrgentRingtone(audioContext))
          .catch((error: unknown) => console.error('Unable to play the urgent task ringtone.', error));
      }

      addNotification({ sourceKey: `urgent-task:${reminderId}`, category: 'tasks', title: 'Urgent task due', description: taskToRemind.title });
    };

    checkUrgentReminders();
    const reminderInterval = window.setInterval(checkUrgentReminders, 1000);
    return () => window.clearInterval(reminderInterval);
  }, [activeReminderTask, tasks, addNotification]);

  useEffect(() => {
    const checkEventReminders = () => {
      if (activeEventReminder) return;
      const now = new Date();
      const today = getKenyaDateKey(now);
      const event = events.find((item) => {
        if (!item.date || !item.reminderMinutesBefore || item.reminderMinutesBefore <= 0) return false;
        if (!doesRecurrenceOccurOnDate(item.date, item.recurrence, today, item.recurrenceUntil)) return false;
        const occurrenceId = `${item.id}:${today}`;
        if (alertedEventOccurrencesRef.current.has(occurrenceId)) return false;
        const startsAt = new Date(`${today}T${item.startTime}:00+03:00`).getTime();
        const reminderAt = startsAt - item.reminderMinutesBefore * 60_000;
        return Number.isFinite(startsAt) && now.getTime() >= reminderAt && now.getTime() <= startsAt;
      });
      if (!event) return;
      alertedEventOccurrencesRef.current.add(`${event.id}:${today}`);
      setActiveEventReminder(event);
      addNotification({ sourceKey: `event-reminder:${event.id}:${today}`, category: 'calendar', title: 'Upcoming LifeOS event', description: `${event.title} starts at ${event.startTime}.` });
    };

    checkEventReminders();
    const interval = window.setInterval(checkEventReminders, 15_000);
    return () => window.clearInterval(interval);
  }, [activeEventReminder, events, addNotification]);

  useEffect(() => {
    if (!authToken || isLoadingState || !isOnline) return;
    const runAutomations = () => {
      const now = new Date();
      const today = getKenyaDateKey(now);
      const dueWorkflows = intelligence.notificationCategories.briefing ? getDueWorkflowReminders(personalization.workflows, now) : [];
      for (const workflow of dueWorkflows) {
        addNotification({ sourceKey: `workflow:${workflow.id}:${today}`, category: 'briefing', title: `Routine time: ${workflow.name}`, description: workflow.description || `${workflow.steps.length} steps are ready when you are.` });
      }
      if (dueWorkflows.length) {
        const prompted = new Set(dueWorkflows.map((workflow) => workflow.id));
        setPersonalization((previous) => ({ ...previous, workflows: previous.workflows.map((workflow) => prompted.has(workflow.id) ? { ...workflow, lastPromptedDate: today } : workflow) }));
      }
      const enabledRules = new Set(intelligence.automationRules.filter((rule) => rule.enabled).map((rule) => rule.id));
      if (!enabledRules.size) return;
      const candidates = getAutomationCandidates({ tasks, events, habits, goals, finance });
      const allowed = candidates.filter((item) => enabledRules.has(item.ruleId) && intelligence.notificationCategories[item.category]);
      if (!allowed.length) return;
      const dateKey = getKenyaDateKey(now);
      const digestMode = intelligence.notificationFrequency === 'daily-digest';
      if (digestMode && (Number(getKenyaClockKey(now).slice(0, 2)) < 20 || !intelligence.notificationCategories.briefing)) return;
      const pending = allowed.filter((item) => !processedAutomationKeysRef.current.has(item.sourceKey));
      if (!pending.length) return;
      pending.forEach((item) => processedAutomationKeysRef.current.add(item.sourceKey));
      const createdAt = now.toISOString();
      const digestKey = `automation-digest:${dateKey}`;
      const existingDigest = intelligence.notifications.find((item) => item.sourceKey === digestKey);
      const notificationItems: LifeNotification[] = digestMode
        ? [{
            id: existingDigest?.id ?? `notification-digest-${dateKey}`, sourceKey: digestKey, category: 'briefing',
            title: 'Your LifeOS daily automation digest',
            description: [existingDigest?.description, ...pending.map((item) => `${item.title}: ${item.description}`)].filter(Boolean).join(' '),
            createdAt: existingDigest?.createdAt ?? createdAt,
            ...(existingDigest?.readAt ? {} : {}),
          }]
        : pending.filter((item) => !notificationKeysRef.current.has(item.sourceKey)).map((item) => ({
            id: `notification-${Date.now()}-${item.sourceKey}`.slice(0, 120), sourceKey: item.sourceKey,
            category: item.category, title: item.title, description: item.description, createdAt,
          }));
      if (digestMode) notificationKeysRef.current.add(digestKey);
      else notificationItems.forEach((item) => notificationKeysRef.current.add(item.sourceKey));
      const executions: AutomationExecution[] = pending.map((item) => ({
        id: `execution-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ruleId: item.ruleId, sourceKey: item.sourceKey, executedAt: createdAt, result: 'notification-created',
      }));
      setIntelligence((previous) => ({
        ...previous,
        notifications: digestMode && existingDigest
          ? previous.notifications.map((item) => item.sourceKey === digestKey ? notificationItems[0] : item).slice(-200)
          : [...previous.notifications, ...notificationItems].slice(-200),
        automationHistory: [...previous.automationHistory, ...executions].slice(-500),
      }));
      if (intelligence.browserNotifications && 'Notification' in window && Notification.permission === 'granted') {
        for (const item of notificationItems) {
          try { new Notification(item.title, { body: item.description, tag: item.sourceKey }); } catch { /* In-app history remains available. */ }
        }
      }
    };
    runAutomations();
    const interval = window.setInterval(runAutomations, 60_000);
    return () => window.clearInterval(interval);
  }, [authToken, isLoadingState, isOnline, tasks, events, habits, goals, finance, personalization.workflows, intelligence.automationRules, intelligence.notificationCategories, intelligence.notificationFrequency, intelligence.automationHistory, intelligence.notifications, intelligence.browserNotifications, addNotification]);

  const handleToggleTask = (taskId: string) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    const today = getKenyaDateKey();
    const recurring = Boolean(task.recurrence && task.recurrence !== 'none');
    const wasCompleted = recurring
      ? task.completedOccurrences?.includes(today) ?? task.completed
      : task.completed;
    const completed = !wasCompleted;
    if (completed) {
      const blockedBy = (task.dependsOn ?? []).find((dependencyId) => {
        const dependency = tasks.find((item) => item.id === dependencyId);
        return dependency && !isTaskCompletedOnDate(dependency, today);
      });
      if (blockedBy) {
        const dependency = tasks.find((item) => item.id === blockedBy);
        setTaskActionMessage(`Complete "${dependency?.title ?? 'the prerequisite task'}" first.`);
        return;
      }
      if (task.subtasks?.some((subtask) => !subtask.completed)) {
        setTaskActionMessage('Complete all subtasks before completing this task.');
        return;
      }
    }

    const nextTasks = tasks.map((item) => item.id !== taskId
      ? item
      : recurring
        ? {
            ...item,
            completedOccurrences: completed
              ? [...new Set([...(item.completedOccurrences ?? []), today])]
              : (item.completedOccurrences ?? []).filter((date) => date !== today),
          }
        : { ...item, completed });
    setTasks(nextTasks);
    const activity: ActivityEvent = {
      id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      entityType: 'task', entityId: task.id, entityTitle: task.title,
      action: completed ? 'completed' : 'reopened', occurredAt: new Date().toISOString(),
    };
    setIntelligence((previous) => ({ ...previous, activityEvents: [...previous.activityEvents, activity].slice(-500) }));

    if (task.goalId && task.milestoneId) {
      setGoals((previous) => previous.map((goal) => {
        if (goal.id !== task.goalId) return goal;
        const milestones = (goal.milestones ?? []).map((milestone) => {
          if (milestone.id !== task.milestoneId) return milestone;
          const linkedTaskIds = milestone.linkedTaskIds?.length ? milestone.linkedTaskIds : [task.id];
          const isComplete = linkedTaskIds.every((linkedId) => {
            const linkedTask = nextTasks.find((item) => item.id === linkedId);
            return linkedTask ? isTaskCompletedOnDate(linkedTask, today) : false;
          });
          return {
            ...milestone,
            completed: isComplete,
            ...(isComplete ? { completedAt: new Date().toISOString() } : { completedAt: undefined }),
          };
        });
        const nextGoal = { ...goal, milestones };
        return { ...nextGoal, percentage: getGoalProgress(nextGoal, finance.contributions) };
      }));
    }
    setTaskActionMessage('');
  };

  const handleToggleTaskSubtask = (taskId: string, subtaskId: string) => {
    setTasks((previous) => previous.map((task) => task.id !== taskId ? task : {
      ...task,
      subtasks: task.subtasks?.map((subtask) => subtask.id === subtaskId
        ? { ...subtask, completed: !subtask.completed }
        : subtask),
    }));
  };

  const handleAddTask = (newTask: Omit<Task, 'id'>) => {
    if (newTask.reminderEnabled) {
      if (typeof window.AudioContext === 'function') {
        try {
          audioContextRef.current ??= new window.AudioContext();
          if (audioContextRef.current.state === 'suspended') {
            void audioContextRef.current
              .resume()
              .catch((error: unknown) => console.error('Unable to enable urgent task audio.', error));
          }
        } catch (error) {
          console.error('Unable to prepare urgent task audio.', error);
        }
      }

    }

    const task = { ...newTask, id: `task-${Date.now()}` };
    setTasks((previous) => [task, ...previous]);
    if (task.goalId && task.milestoneId) {
      setGoals((previous) => previous.map((goal) => goal.id !== task.goalId ? goal : {
        ...goal,
        milestones: goal.milestones?.map((milestone) => milestone.id !== task.milestoneId ? milestone : {
          ...milestone,
          linkedTaskIds: [...new Set([...(milestone.linkedTaskIds ?? []), task.id])],
        }),
      }));
    }
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((previous) => previous.filter((task) => task.id !== taskId));
    setGoals((previous) => previous.map((goal) => ({
      ...goal,
      milestones: goal.milestones?.map((milestone) => ({
        ...milestone,
        linkedTaskIds: (milestone.linkedTaskIds ?? []).filter((id) => id !== taskId),
      })),
    })));
  };

  const handleUpdateTask = (updatedTask: Task) => {
    const previousTask = tasks.find((task) => task.id === updatedTask.id);
    setTasks((previous) => previous.map((task) => task.id === updatedTask.id ? updatedTask : task));
    const oldDueAt = previousTask?.dueAt ? Date.parse(previousTask.dueAt) : NaN;
    const newDueAt = updatedTask.dueAt ? Date.parse(updatedTask.dueAt) : NaN;
    if (Number.isFinite(oldDueAt) && Number.isFinite(newDueAt) && newDueAt > oldDueAt) {
      const activity: ActivityEvent = {
        id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        entityType: 'task', entityId: updatedTask.id, entityTitle: updatedTask.title,
        action: 'rescheduled', previousDueAt: previousTask?.dueAt, newDueAt: updatedTask.dueAt, occurredAt: new Date().toISOString(),
      };
      setIntelligence((previous) => ({ ...previous, activityEvents: [...previous.activityEvents, activity].slice(-500) }));
    }
    for (const reminderId of alertedTaskIdsRef.current) {
      if (reminderId.startsWith(`${updatedTask.id}:`)) alertedTaskIdsRef.current.delete(reminderId);
    }
    if (updatedTask.reminderEnabled) {
      if (typeof window.AudioContext === 'function') {
        try {
          audioContextRef.current ??= new window.AudioContext();
          if (audioContextRef.current.state === 'suspended') {
            void audioContextRef.current.resume().catch((error: unknown) =>
              console.error('Unable to enable urgent task audio.', error)
            );
          }
        } catch (error) {
          console.error('Unable to prepare urgent task audio.', error);
        }
      }
    }
  };

  const handleAddEvent = (newEvent: Omit<CalendarEvent, 'id'>) => {
    setEvents((previous) => [
      ...previous,
      { ...newEvent, id: `event-${Date.now()}` },
    ]);
  };

  const handleDeleteEvent = (eventId: string) => {
    setEvents((previous) => previous.filter((event) => event.id !== eventId));
  };

  const handleUpdateEvent = (updatedEvent: CalendarEvent) => {
    setEvents((previous) => previous.map((event) => event.id === updatedEvent.id ? updatedEvent : event));
  };

  const handleToggleHabitToday = (habitId: string) => {
    const today = getKenyaDateKey();
    const now = new Date();
    setHabits((previous) => previous.map((habit) => {
      if (habit.id !== habitId) return habit;
      const currentRecord = habit.records?.find((record) => record.date === today);
      const wasCompleted = currentRecord?.completed ?? habit.completedToday;
      const completed = !wasCompleted;
      const records = (habit.records ?? []).filter((record) => record.date !== today);
      records.push({ date: today, value: completed ? (habit.targetValue ?? 1) : 0, completed });
      const updatedHabit = { ...habit, records, completedToday: completed };
      const analytics = getHabitAnalytics(updatedHabit, now);
      return {
        ...updatedHabit,
        streakDays: analytics.currentStreak,
        percentage: analytics.weeklyConsistency ?? habit.percentage,
      };
    }));
  };

  const handleAddHabit = (newHabit: Omit<Habit, 'id'>) => {
    setHabits((previous) => [
      ...previous,
      { ...newHabit, id: `habit-${Date.now()}` },
    ]);
  };

  const handleDeleteHabit = (habitId: string) => {
    setHabits((previous) => previous.filter((habit) => habit.id !== habitId));
  };

  const handleUpdateFinance = (nextFinance: FinancialData) => {
    setFinance(nextFinance);
    setGoals((previous) => previous.map((goal) => goal.type === 'savings' && goal.targetValue
      ? { ...goal, percentage: getGoalProgress(goal, nextFinance.contributions) }
      : goal));
  };

  const handleUpdateGoal = (nextGoal: Goal) => {
    const updatedGoal = {
      ...nextGoal,
      percentage: getGoalProgress(nextGoal, finance.contributions),
    };
    setGoals((previous) => previous.map((goal) => goal.id === updatedGoal.id ? updatedGoal : goal));
  };

  const handleAddGoal = (newGoal: Omit<Goal, 'id'>) => {
    setGoals((previous) => [...previous, { ...newGoal, id: `goal-${Date.now()}` }]);
  };

  const handleDeleteGoal = (goalId: string) => {
    setGoals((previous) => previous.filter((goal) => goal.id !== goalId));
    setTasks((previous) => previous.map((task) => task.goalId !== goalId
      ? task
      : { ...task, goalId: undefined, milestoneId: undefined }));
    setFinance((previous) => ({
      ...previous,
      contributions: (previous.contributions ?? []).filter((contribution) => contribution.goalId !== goalId),
    }));
  };

  const handleUpdateProfile = (nextProfile: LifeProfile) => {
    setProfile(nextProfile);
  };

  const handleExportWorkspace = () => {
    const contents = { exportedAt: new Date().toISOString(), tasks, events, habits, goals, finance, profile, intelligence, personalization };
    const blob = new Blob([JSON.stringify(contents, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lifeos-export-${getKenyaDateKey()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDeleteAccount = async () => {
    if (!authToken) throw new Error('Sign in again before deleting your account.');
    await deleteLifeOSAccount(authToken);
    resetWorkspace();
    setAuthToken(null);
    setAuthUser(null);
    setCurrentTab('Dashboard');
    setIsLoadingState(false);
    setPersistenceError('');
  };

  const handleSelectNavTab = (tab: NavItem) => {
    setCurrentTab(tab);
    setPersonalization((previous) => ({
      ...previous,
      interactionCounts: { ...previous.interactionCounts, [tab]: Math.min(10_000, (previous.interactionCounts[tab] ?? 0) + 1) },
    }));
  };

  const completeAuthentication = (token: string, user: AuthUser) => {
    resetWorkspace();
    setIsLoadingState(true);
    setAuthToken(token);
    setAuthUser(user);
  };

  const handleLogin = async (email: string, password: string) => {
    const result = await login(email, password);
    completeAuthentication(result.token, result.user);
  };

  const handleRegister = async (name: string, email: string, password: string, profileAnswers: LifeProfile): Promise<RegistrationResult> => {
    return register(name, email, password, profileAnswers);
  };

  const handleLogout = () => {
    if (!authToken) return;
    void logout(authToken)
      .then(() => {
        resetWorkspace();
        setAuthToken(null);
        setAuthUser(null);
        setIsLoadingState(false);
        setCurrentTab('Dashboard');
      })
      .catch((error: unknown) => setPersistenceError(error instanceof Error ? error.message : 'Unable to sign out.'));
  };

  return (
    <>
      <AuthModal
        isOpen={isAuthReady && !authToken}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
      <InstallPwaButton />
      {persistenceError && (
        <div className="fixed bottom-16 left-1/2 z-[80] -translate-x-1/2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xl" role="alert">
          {persistenceError}
          {hasSyncConflict && <button type="button" className="ml-3 underline" onClick={reloadLatestWorkspace}>Reload latest workspace</button>}
        </div>
      )}
      {taskActionMessage && (
        <div className="fixed bottom-16 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xl" role="alert">
          {taskActionMessage}
          <button type="button" onClick={() => setTaskActionMessage('')} aria-label="Dismiss task message">×</button>
        </div>
      )}
      <ReferenceDashboard
        currentTab={currentTab}
        tasks={tasks}
        events={events}
        habits={habits}
        onToggleHabitToday={handleToggleHabitToday}
        goals={goals}
        finance={finance}
        notificationCount={unreadNotifications}
        intelligence={intelligence}
        onUpdateIntelligence={setIntelligence}
        personalization={personalization}
        onUpdatePersonalization={setPersonalization}
        onExportWorkspace={handleExportWorkspace}
        onDeleteAccount={handleDeleteAccount}
        onSelectTab={handleSelectNavTab}
        onToggleTask={handleToggleTask}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenAssistant={() => setIsExploreAIOpen(true)}
        onOpenProfile={() => setIsPremiumOpen(true)}
        onOpenPremium={() => setIsPremiumOpen(true)}
        onOpenTasks={() => setViewAllModalType('tasks')}
        onOpenCalendar={() => setViewAllModalType('calendar')}
        onOpenHabits={() => setViewAllModalType('habits')}
        onOpenFinance={() => setViewAllModalType('finance')}
        onOpenGoals={() => setViewAllModalType('goals')}
        profile={profile}
        userName={authUser?.name ?? 'LifeOS user'}
        onUpdateProfile={handleUpdateProfile}
        isDashboardLoading={!isAuthReady || (Boolean(authToken) && isLoadingState)}
        isOnline={isOnline}
      />

      {activeReminderTask && (
        <div className="urgent-reminder-toast" role="alert">
          <div className="urgent-reminder-copy">
            <strong>Urgent task due</strong>
            <span>{activeReminderTask.title}</span>
          </div>
          <button
            onClick={() => {
              handleToggleTask(activeReminderTask.id);
              setActiveReminderTask(null);
            }}
          >
            Mark complete
          </button>
          <button className="urgent-reminder-dismiss" onClick={() => setActiveReminderTask(null)}>
            Dismiss
          </button>
        </div>
      )}
      {activeEventReminder && (
        <div className="urgent-reminder-toast" role="alert">
          <div className="urgent-reminder-copy">
            <strong>Upcoming event</strong>
            <span>{activeEventReminder.title} · {activeEventReminder.startTime}</span>
          </div>
          <button className="urgent-reminder-dismiss" onClick={() => setActiveEventReminder(null)}>Dismiss</button>
        </div>
      )}

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        tasks={tasks}
        events={events}
        habits={habits}
        goals={goals}
        onSelectResult={(type) => {
          if (type === 'task') setViewAllModalType('tasks');
          if (type === 'goal') setViewAllModalType('goals');
          if (type === 'event') setViewAllModalType('calendar');
          if (type === 'habit') setViewAllModalType('habits');
        }}
      />

      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={[...intelligence.notifications].reverse()}
        onMarkAllRead={markAllNotificationsRead}
        onClearAll={() => setIntelligence((previous) => ({ ...previous, notifications: [] }))}
      />

      <ExploreAIModal
        isOpen={isExploreAIOpen}
        onClose={() => setIsExploreAIOpen(false)}
        token={authToken ?? ''}
        isEnabled={intelligence.aiEnabled}
      />

      <PremiumModal
        isOpen={isPremiumOpen}
        onClose={() => setIsPremiumOpen(false)}
        userName={authUser?.name}
        onLogout={() => {
          setIsPremiumOpen(false);
          handleLogout();
        }}
      />

      <ViewAllModal
        type={viewAllModalType}
        onClose={() => setViewAllModalType(null)}
        tasks={tasks}
        onToggleTask={handleToggleTask}
        onToggleTaskSubtask={handleToggleTaskSubtask}
        onAddTask={handleAddTask}
        onDeleteTask={handleDeleteTask}
        onUpdateTask={handleUpdateTask}
        events={events}
        onAddEvent={handleAddEvent}
        onUpdateEvent={handleUpdateEvent}
        onDeleteEvent={handleDeleteEvent}
        habits={habits}
        onToggleHabitToday={handleToggleHabitToday}
        onAddHabit={handleAddHabit}
        onDeleteHabit={handleDeleteHabit}
        finance={finance}
        onUpdateFinance={handleUpdateFinance}
        goals={goals}
        onAddGoal={handleAddGoal}
        onDeleteGoal={handleDeleteGoal}
        onUpdateGoal={handleUpdateGoal}
      />
    </>
  );
}
