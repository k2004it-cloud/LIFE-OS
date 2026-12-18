import { useEffect, useRef, useState } from 'react';
import { ReferenceDashboard } from './components/ReferenceDashboard';
import { ExploreAIModal } from './components/ExploreAIModal';
import { NotificationsModal } from './components/NotificationsModal';
import { PremiumModal } from './components/PremiumModal';
import { SearchModal } from './components/SearchModal';
import { ModalType, ViewAllModal } from './components/ViewAllModal';
import { createEmptyFinance, createEmptyProfile } from './data/emptyState';
import { CalendarEvent, FinancialData, Goal, Habit, LifeProfile, NavItem, Task } from './types';
import { AuthModal } from './components/AuthModal';
import { InstallPwaButton } from './components/InstallPwaButton';
import {
  AuthUser,
  RegistrationResult,
  getState,
  getStoredAuth,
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
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isExploreAIOpen, setIsExploreAIOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [viewAllModalType, setViewAllModalType] = useState<ModalType>(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [activeReminderTask, setActiveReminderTask] = useState<Task | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const alertedTaskIdsRef = useRef(new Set<string>());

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
    setTasks([]);
    setEvents([]);
    setHabits([]);
    setGoals([]);
    setFinance(createEmptyFinance());
    setProfile(createEmptyProfile());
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
    getState<{ tasks: Task[]; events: CalendarEvent[]; habits: Habit[]; goals: typeof goals; finance: typeof finance; profile?: LifeProfile }>(authToken)
      .then((state) => {
        if (cancelled) return;
        setTasks(state.tasks);
        setEvents(state.events);
        setHabits(state.habits);
        setGoals(state.goals);
        setFinance(state.finance);
        if (state.profile) setProfile(state.profile);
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
    if (!authToken || isLoadingState || !isOnline) return;
    const timeout = window.setTimeout(() => {
      void saveState(authToken, { tasks, events, habits, goals, finance, profile })
        .then(() => setPersistenceError(''))
        .catch((error: unknown) => setPersistenceError(error instanceof Error ? error.message : 'Unable to save changes.'));
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [authToken, isLoadingState, isOnline, tasks, events, habits, goals, finance, profile]);

  useEffect(() => {
    const checkUrgentReminders = () => {
      if (activeReminderTask) return;

      const now = Date.now();
      const taskToRemind = tasks.find((task) => {
        if (
          task.completed ||
          task.priority !== 'High' ||
          !task.reminderEnabled ||
          !task.dueAt ||
          alertedTaskIdsRef.current.has(task.id)
        ) {
          return false;
        }

        const dueAt = Date.parse(task.dueAt);
        return Number.isFinite(dueAt) && dueAt <= now;
      });

      if (!taskToRemind) return;

      alertedTaskIdsRef.current.add(taskToRemind.id);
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

      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('Urgent task due', {
            body: taskToRemind.title,
            tag: `task-${taskToRemind.id}`,
          });
        } catch (error) {
          console.error('Unable to show the urgent task notification.', error);
        }
      }
    };

    checkUrgentReminders();
    const reminderInterval = window.setInterval(checkUrgentReminders, 1000);
    return () => window.clearInterval(reminderInterval);
  }, [activeReminderTask, tasks]);

  const handleToggleTask = (taskId: string) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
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

      if ('Notification' in window && Notification.permission === 'default') {
        void Notification.requestPermission().catch((error: unknown) =>
          console.error('Unable to request notification permission.', error)
        );
      }
    }

    setTasks((previous) => [
      { ...newTask, id: `task-${Date.now()}` },
      ...previous,
    ]);
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((previous) => previous.filter((task) => task.id !== taskId));
  };

  const handleUpdateTask = (updatedTask: Task) => {
    setTasks((previous) => previous.map((task) => task.id === updatedTask.id ? updatedTask : task));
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

  const handleUpdateHabitPercentage = (habitId: string, delta: number) => {
    setHabits((previous) =>
      previous.map((habit) =>
        habit.id === habitId
          ? {
              ...habit,
              percentage: Math.max(0, Math.min(100, habit.percentage + delta)),
            }
          : habit
      )
    );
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
  };

  const handleUpdateGoal = (nextGoal: Goal) => {
    setGoals((previous) => previous.map((goal) => goal.id === nextGoal.id ? nextGoal : goal));
  };

  const handleUpdateProfile = (nextProfile: LifeProfile) => {
    setProfile(nextProfile);
  };

  const handleSelectNavTab = (tab: NavItem) => {
    setCurrentTab(tab);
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
        </div>
      )}
      <ReferenceDashboard
        currentTab={currentTab}
        tasks={tasks}
        events={events}
        habits={habits}
        goals={goals}
        finance={finance}
        notificationCount={notificationCount}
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
        onClearAll={() => setNotificationCount(0)}
      />

      <ExploreAIModal
        isOpen={isExploreAIOpen}
        onClose={() => setIsExploreAIOpen(false)}
        token={authToken ?? ''}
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
        onAddTask={handleAddTask}
        onDeleteTask={handleDeleteTask}
        onUpdateTask={handleUpdateTask}
        events={events}
        onAddEvent={handleAddEvent}
        onDeleteEvent={handleDeleteEvent}
        habits={habits}
        onUpdateHabitPercentage={handleUpdateHabitPercentage}
        onAddHabit={handleAddHabit}
        onDeleteHabit={handleDeleteHabit}
        finance={finance}
        onUpdateFinance={handleUpdateFinance}
        goals={goals}
        onUpdateGoal={handleUpdateGoal}
      />
    </>
  );
}
