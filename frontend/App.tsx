import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ExploreAIModal } from './components/ExploreAIModal';
import { NotificationsModal } from './components/NotificationsModal';
import { PremiumModal } from './components/PremiumModal';
import { SearchModal } from './components/SearchModal';
import { ModalType, ViewAllModal } from './components/ViewAllModal';
import { createDefaultIntelligenceSettings, createDefaultPersonalization, createEmptyFinance, createEmptyProfile } from './data/emptyState';
import { ActivityEvent, AutomationExecution, CalendarEvent, FinancialData, Goal, Habit, IntelligenceSettings, LifeNotification, LifeProfile, NavItem, PersonalizationSettings, Task, WorkspaceState } from './types';
import { AuthModal } from './components/AuthModal';
import { InstallPwaButton } from './components/InstallPwaButton';
import { PwaLifecycle } from './components/PwaLifecycle';
import { LifeOSLogo } from './components/LifeOSLogo';
import { getKenyaClockKey, getKenyaDateKey, setWorkspaceTimePreferences } from './kenyaTime';
import { getAutomationCandidates, getDueWorkflowReminders } from './data/automation';
import { clearLocalAlarmSound, clearOfflineWorkspace, isOfflineChangePending, readLocalAlarmSound, readOfflineWorkspace, writeLocalAlarmSound, writeOfflineWorkspace } from './data/offlineStore';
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
  subscribeToAuthChanges,
  requestPasswordReset,
  updateAccountPassword,
} from './api';

const ReferenceDashboard = lazy(() => import('./components/ReferenceDashboard').then((module) => ({ default: module.ReferenceDashboard })));

const navigationItems: NavItem[] = ['Dashboard', 'Tasks', 'Calendar', 'Habits', 'Finance', 'Goals', 'AI Assistant', 'Reports', 'Settings', 'Help & Support'];

function tabFromHash(): NavItem | null {
  const slug = decodeURIComponent(window.location.hash.replace(/^#\/?/, '')).replaceAll('-', ' ');
  return navigationItems.find((item) => item.toLowerCase() === slug.toLowerCase()) ?? null;
}

function hashForTab(tab: NavItem): string {
  return `#${encodeURIComponent(tab.toLowerCase().replaceAll(' ', '-'))}`;
}

function playUrgentRingtone(audioContext: AudioContext, style: 'lifeos' | 'gentle' | 'digital' = 'lifeos') {
  const now = audioContext.currentTime;
  const tones = style === 'gentle'
    ? [{ frequency: 523, start: 0 }, { frequency: 659, start: 0.38 }, { frequency: 784, start: 0.76 }]
    : style === 'digital'
      ? [{ frequency: 1046, start: 0 }, { frequency: 784, start: 0.16 }, { frequency: 1046, start: 0.32 }, { frequency: 784, start: 0.48 }]
      : [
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
    oscillator.type = style === 'digital' ? 'square' : 'sine';
    oscillator.frequency.setValueAtTime(frequency, toneStart);
    gain.gain.setValueAtTime(0.0001, toneStart);
    const duration = style === 'gentle' ? 0.34 : style === 'digital' ? 0.12 : 0.2;
    // Use a healthy app-level signal while leaving final loudness to OS/device volume.
    gain.gain.exponentialRampToValueAtTime(style === 'gentle' ? 0.38 : 0.62, toneStart + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, toneStart + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(toneStart);
    oscillator.stop(toneStart + duration + 0.01);
  });
}

export default function App() {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isLoadingState, setIsLoadingState] = useState(false);
  const [isWorkspaceReady, setIsWorkspaceReady] = useState(false);
  const [minimumLoadingTimeElapsed, setMinimumLoadingTimeElapsed] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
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
  const [activeInAppAlarm, setActiveInAppAlarm] = useState<string | null>(null);
  const [popupNotification, setPopupNotification] = useState<LifeNotification | null>(null);
  const [deviceSoundName, setDeviceSoundName] = useState('');
  const [deviceSoundError, setDeviceSoundError] = useState('');
  const [taskActionMessage, setTaskActionMessage] = useState('');
  const audioContextRef = useRef<AudioContext | null>(null);
  const deviceAudioRef = useRef<HTMLAudioElement | null>(null);
  const deviceAudioUrlRef = useRef<string | null>(null);
  const alertedTaskIdsRef = useRef(new Set<string>());
  const alertedEventOccurrencesRef = useRef(new Set<string>());
  const processedAutomationKeysRef = useRef(new Set<string>());
  const notificationKeysRef = useRef(new Set<string>());
  const workspaceRevisionRef = useRef<string | null>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const saveGenerationRef = useRef(0);
  const loadingTimeoutRef = useRef<number | null>(null);
  const authTokenRef = useRef<string | null>(null);
  const logoutInFlightRef = useRef<Promise<void> | null>(null);
  authTokenRef.current = authToken;
  const [hasSyncConflict, setHasSyncConflict] = useState(false);
  const [hasPendingSync, setHasPendingSync] = useState(false);
  const workspaceBaselineRef = useRef('');
  const pendingOfflineRef = useRef(false);
  const retryCountRef = useRef(0);
  const [retryTick, setRetryTick] = useState(0);
  const getWorkspaceSnapshot = (): WorkspaceState => ({ tasks, events, habits, goals, finance, profile, intelligence, personalization });
  const saveSettingsNow = async (overrides: Partial<WorkspaceState> = {}) => {
    if (!authUser?.id || !authToken || !isWorkspaceReady) throw new Error('Sign in and load your LifeOS workspace before saving settings.');
    const base = currentWorkspaceRef.current ?? getWorkspaceSnapshot();
    const snapshot = { ...base, ...overrides };
    if (!isOnline) {
      await writeOfflineWorkspace({ userId: authUser.id, state: snapshot, revision: workspaceRevisionRef.current, pendingSync: true, savedLocallyAt: new Date().toISOString() });
      pendingOfflineRef.current = true;
      setHasPendingSync(true);
      return;
    }
    const operation = saveQueueRef.current.then(async () => {
      const latest = { ...(currentWorkspaceRef.current ?? snapshot), ...overrides };
      const revision = await saveState(authToken, latest, workspaceRevisionRef.current);
      workspaceRevisionRef.current = revision;
      workspaceBaselineRef.current = JSON.stringify(latest);
      pendingOfflineRef.current = false;
      setHasPendingSync(false);
      setHasSyncConflict(false);
      setPersistenceError('');
      await writeOfflineWorkspace({ userId: authUser.id, state: latest, revision, pendingSync: false, savedLocallyAt: new Date().toISOString() }).catch(() => undefined);
    });
    saveQueueRef.current = operation.catch(() => undefined);
    await operation;
  };
  const currentWorkspaceRef = useRef<WorkspaceState | null>(null);
  currentWorkspaceRef.current = getWorkspaceSnapshot();
  const shouldShowStartupScreen = !isAuthReady || Boolean(authToken && isLoadingState);

  useEffect(() => {
    if (!shouldShowStartupScreen) return;
    setMinimumLoadingTimeElapsed(false);
    if (loadingTimeoutRef.current !== null) window.clearTimeout(loadingTimeoutRef.current);
    loadingTimeoutRef.current = window.setTimeout(() => {
      setMinimumLoadingTimeElapsed(true);
      loadingTimeoutRef.current = null;
    }, 2500);
  }, [shouldShowStartupScreen]);

  useEffect(() => () => {
    if (loadingTimeoutRef.current !== null) window.clearTimeout(loadingTimeoutRef.current);
  }, []);

  useEffect(() => {
    let current = true;
    if (deviceAudioUrlRef.current) URL.revokeObjectURL(deviceAudioUrlRef.current);
    deviceAudioUrlRef.current = null;
    deviceAudioRef.current = null;
    setDeviceSoundName('');
    if (authUser?.id) {
      void readLocalAlarmSound(authUser.id).then((sound) => {
        if (!current || !sound) return;
        const url = URL.createObjectURL(sound.blob);
        deviceAudioUrlRef.current = url;
        deviceAudioRef.current = new Audio(url);
        deviceAudioRef.current.preload = 'auto';
        setDeviceSoundName(sound.name);
      }).catch((error: unknown) => console.error('Unable to load the device alarm sound.', error));
    }
    return () => {
      current = false;
      if (deviceAudioUrlRef.current) URL.revokeObjectURL(deviceAudioUrlRef.current);
      deviceAudioUrlRef.current = null;
      deviceAudioRef.current = null;
    };
  }, [authUser?.id]);
  const applyWorkspaceSnapshot = (state: WorkspaceState) => {
    setTasks(state.tasks); setEvents(state.events); setHabits(state.habits); setGoals(state.goals); setFinance(state.finance);
    setProfile(state.profile); setIntelligence(state.intelligence); setPersonalization(state.personalization);
    setCurrentTab(tabFromHash() ?? state.personalization.general.landingPage);
    notificationKeysRef.current = new Set(state.intelligence.notifications.map((item) => item.sourceKey));
    processedAutomationKeysRef.current = new Set(state.intelligence.automationHistory.map((item) => item.sourceKey));
  };

  useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('LifeOS background operation failed:', { name: event.reason instanceof Error ? event.reason.name : 'UnknownError' });
      setPersistenceError('LifeOS could not finish a background action. Your local workspace is kept; retry when the connection is stable.');
    };
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

  const resetWorkspace = () => {
    saveGenerationRef.current += 1;
    workspaceRevisionRef.current = null;
    workspaceBaselineRef.current = '';
    pendingOfflineRef.current = false;
    setTasks([]);
    setEvents([]);
    setHabits([]);
    setGoals([]);
    setFinance(createEmptyFinance());
    setProfile(createEmptyProfile());
    setIntelligence(createDefaultIntelligenceSettings());
    setPersonalization(createDefaultPersonalization());
    setHasPendingSync(false);
    setIsWorkspaceReady(false);
    setHasSyncConflict(false);
    alertedTaskIdsRef.current.clear();
    alertedEventOccurrencesRef.current.clear();
    processedAutomationKeysRef.current.clear();
    notificationKeysRef.current.clear();
  };

  useEffect(() => {
    let cancelled = false;
    let unsubscribeAuth: () => void = () => {};
    try {
      unsubscribeAuth = subscribeToAuthChanges((signedIn, refreshedToken, event) => {
        if (event === 'PASSWORD_RECOVERY' && refreshedToken) {
          setIsPasswordRecovery(true);
          setAuthToken(refreshedToken);
          return;
        }
        if (signedIn) {
          if (refreshedToken) setAuthToken((current) => current ? refreshedToken : current);
          return;
        }
        resetWorkspace();
        setAuthToken(null);
        setAuthUser(null);
        setIsLoadingState(false);
        setCurrentTab('Dashboard');
      });
    } catch {
      // getStoredAuth below reports missing or invalid Supabase configuration to the user.
    }
    getStoredAuth()
      .then((auth) => {
        if (cancelled || !auth) return;
        setIsLoadingState(true);
        setAuthToken(auth.token);
        setAuthUser(auth.user);
      })
      .catch(() => {
        if (!cancelled) setPersistenceError('LifeOS could not restore your sign-in session. Check your connection or sign in again.');
      })
      .finally(() => {
        if (!cancelled) setIsAuthReady(true);
      });
    return () => {
      cancelled = true;
      unsubscribeAuth();
    };
  }, []);

  useEffect(() => {
    const restoreRoute = () => {
      const tab = tabFromHash();
      if (tab) setCurrentTab(tab);
    };
    window.addEventListener('popstate', restoreRoute);
    window.addEventListener('hashchange', restoreRoute);
    return () => {
      window.removeEventListener('popstate', restoreRoute);
      window.removeEventListener('hashchange', restoreRoute);
    };
  }, []);

  useEffect(() => {
    if (!authToken || isWorkspaceReady) return;
    let cancelled = false;
    setIsLoadingState(true);
    void (async () => {
      const cached = authUser?.id ? await readOfflineWorkspace(authUser.id).catch(() => null) : null;
      try {
        const remote = await getState(authToken);
        if (cancelled) return;
        if (cached?.pendingSync) {
          try {
            const revision = await saveState(authToken, cached.state, cached.revision);
            workspaceRevisionRef.current = revision;
            pendingOfflineRef.current = false;
            setHasPendingSync(false);
            workspaceBaselineRef.current = JSON.stringify(cached.state);
            applyWorkspaceSnapshot(cached.state);
            setIsWorkspaceReady(true);
            if (authUser?.id) void writeOfflineWorkspace({ ...cached, revision, pendingSync: false, savedLocallyAt: new Date().toISOString() }).catch(() => undefined);
          } catch (error) {
            if (!(error instanceof WorkspaceConflictError)) throw error;
            workspaceRevisionRef.current = cached.revision;
            pendingOfflineRef.current = true;
            setHasPendingSync(true);
            workspaceBaselineRef.current = JSON.stringify(cached.state);
            applyWorkspaceSnapshot(cached.state);
            setIsWorkspaceReady(true);
            setHasSyncConflict(true);
            setPersistenceError('This saved workspace changed on another device. Your offline copy is preserved here; export it or choose which version to keep.');
          }
        } else {
          workspaceRevisionRef.current = remote.revision;
          pendingOfflineRef.current = false;
          setHasPendingSync(false);
          workspaceBaselineRef.current = JSON.stringify(remote.state);
          applyWorkspaceSnapshot(remote.state);
          setIsWorkspaceReady(true);
          if (authUser?.id) void writeOfflineWorkspace({ userId: authUser.id, state: remote.state, revision: remote.revision, pendingSync: false, savedLocallyAt: new Date().toISOString() }).catch(() => undefined);
          setHasSyncConflict(false);
          setPersistenceError('');
        }
      } catch (error) {
        if (cancelled) return;
        if (cached) {
          workspaceRevisionRef.current = cached.revision;
          pendingOfflineRef.current = cached.pendingSync;
          setHasPendingSync(cached.pendingSync);
          workspaceBaselineRef.current = JSON.stringify(cached.state);
          applyWorkspaceSnapshot(cached.state);
          setIsWorkspaceReady(true);
          setHasSyncConflict(false);
          setPersistenceError('');
        } else {
          setIsWorkspaceReady(false);
          setPersistenceError('LifeOS could not load your workspace. Check the connection and retry; your browser copy has not been replaced.');
        }
      }
    })()
      .finally(() => {
        if (!cancelled) setIsLoadingState(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, authUser?.id]);

  useEffect(() => {
    if (!authUser?.id || !authToken || isLoadingState || !isWorkspaceReady) return;
    const snapshot = getWorkspaceSnapshot();
    const serialized = JSON.stringify(snapshot);
    const pendingSync = isOfflineChangePending(serialized, workspaceBaselineRef.current, pendingOfflineRef.current);
    pendingOfflineRef.current = pendingSync;
    setHasPendingSync(pendingSync);
    void writeOfflineWorkspace({ userId: authUser.id, state: snapshot, revision: workspaceRevisionRef.current, pendingSync, savedLocallyAt: new Date().toISOString() })
      .catch(() => setPersistenceError('This browser could not save an offline copy. Keep LifeOS open while you reconnect so changes can sync.'));
  }, [authUser?.id, authToken, isLoadingState, isWorkspaceReady, tasks, events, habits, goals, finance, profile, intelligence, personalization]);

  useEffect(() => {
    if (!authToken || isLoadingState || !isWorkspaceReady || !isOnline || hasSyncConflict) return;
    const snapshotForCheck = getWorkspaceSnapshot();
    if (!isOfflineChangePending(JSON.stringify(snapshotForCheck), workspaceBaselineRef.current, pendingOfflineRef.current)) return;
    const saveGeneration = saveGenerationRef.current;
    const timeout = window.setTimeout(() => {
      saveQueueRef.current = saveQueueRef.current.then(async () => {
        if (saveGeneration !== saveGenerationRef.current) return;
        try {
          const snapshot = getWorkspaceSnapshot();
          const revision = await saveState(authToken, snapshot, workspaceRevisionRef.current);
          workspaceRevisionRef.current = revision;
          const latestSnapshot = currentWorkspaceRef.current ?? snapshot;
          const newerLocalEdits = JSON.stringify(latestSnapshot) !== JSON.stringify(snapshot);
          pendingOfflineRef.current = newerLocalEdits;
          setHasPendingSync(newerLocalEdits);
          workspaceBaselineRef.current = JSON.stringify(snapshot);
          retryCountRef.current = 0;
          setPersistenceError('');
          if (authUser?.id) void writeOfflineWorkspace({ userId: authUser.id, state: latestSnapshot, revision, pendingSync: newerLocalEdits, savedLocallyAt: new Date().toISOString() }).catch(() => undefined);
        } catch (error) {
          pendingOfflineRef.current = true;
          setHasPendingSync(true);
          if (error instanceof WorkspaceConflictError) {
            setHasSyncConflict(true);
          } else if (isOnline && retryCountRef.current < 6) {
            const delay = Math.min(30_000, 1000 * 2 ** retryCountRef.current);
            retryCountRef.current += 1;
            window.setTimeout(() => setRetryTick((tick) => tick + 1), delay);
          }
          setPersistenceError(error instanceof WorkspaceConflictError ? error.message : !isOnline ? 'Connection lost. Your changes are saved on this device and will retry when you reconnect.' : 'LifeOS could not sync this change. Your local copy is kept; retry in a moment.');
        }
      });
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [authToken, authUser?.id, isLoadingState, isWorkspaceReady, isOnline, hasSyncConflict, retryTick, tasks, events, habits, goals, finance, profile, intelligence, personalization]);

  const reloadLatestWorkspace = () => {
    if (!authToken) return;
    if (pendingOfflineRef.current && !window.confirm('Reloading the server copy will replace the offline changes currently open in LifeOS. Download an export first if you want to keep a copy. Continue?')) return;
    setIsLoadingState(true);
    saveGenerationRef.current += 1;
    void saveQueueRef.current.then(() => getState(authToken)).then(({ state, revision }) => {
      workspaceRevisionRef.current = revision;
      pendingOfflineRef.current = false;
      setHasPendingSync(false);
      workspaceBaselineRef.current = JSON.stringify(state);
      setTasks(state.tasks); setEvents(state.events); setHabits(state.habits); setGoals(state.goals); setFinance(state.finance);
      setProfile(state.profile); setIntelligence(state.intelligence); setPersonalization(state.personalization);
      if (authUser?.id) void writeOfflineWorkspace({ userId: authUser.id, state, revision, pendingSync: false, savedLocallyAt: new Date().toISOString() }).catch(() => undefined);
      setHasSyncConflict(false); setPersistenceError('');
    }).catch(() => setPersistenceError('LifeOS could not reload the server copy. Your offline copy is still available.'))
      .finally(() => setIsLoadingState(false));
  };

  const keepOfflineWorkspace = async () => {
    if (!authToken || !authUser?.id || !pendingOfflineRef.current) return;
    if (!window.confirm('This replaces the server workspace with this browser’s offline copy. LifeOS will download a JSON backup containing both versions first. Continue?')) return;
    try {
      const latest = await getState(authToken);
      const snapshot = getWorkspaceSnapshot();
      const backup = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), reason: 'workspace-conflict-resolution', offlineWorkspace: snapshot, serverWorkspace: latest.state }, null, 2)], { type: 'application/json' });
      const backupUrl = URL.createObjectURL(backup);
      const backupLink = document.createElement('a');
      backupLink.href = backupUrl;
      backupLink.download = `lifeos-conflict-backup-${getKenyaDateKey()}.json`;
      backupLink.click();
      window.setTimeout(() => URL.revokeObjectURL(backupUrl), 1000);
      const revision = await saveState(authToken, snapshot, latest.revision);
      workspaceRevisionRef.current = revision;
      workspaceBaselineRef.current = JSON.stringify(snapshot);
      pendingOfflineRef.current = false;
      setHasPendingSync(false);
      setHasSyncConflict(false);
      setPersistenceError('');
      await writeOfflineWorkspace({ userId: authUser.id, state: snapshot, revision, pendingSync: false, savedLocallyAt: new Date().toISOString() });
    } catch (error) {
      if (error instanceof WorkspaceConflictError) setPersistenceError('The server changed again while resolving this conflict. Your offline copy is still preserved; reload and review the latest version.');
      else setPersistenceError('LifeOS could not synchronize the offline copy. It is still stored on this device.');
    }
  };

  const clearThisDeviceCopy = async () => {
    if (!authUser?.id) return;
    if (pendingOfflineRef.current && !window.confirm('This browser has changes that have not synced. Export them before clearing this device copy. Clear it anyway?')) return;
    if (!pendingOfflineRef.current && !window.confirm('Remove the saved LifeOS copy from this browser? Your server workspace will not be changed.')) return;
    try {
      await clearOfflineWorkspace(authUser.id);
      pendingOfflineRef.current = false;
      setHasPendingSync(false);
      setPersistenceError('Offline copy removed from this browser. The signed-in workspace is still available online.');
    } catch {
      setPersistenceError('LifeOS could not clear this browser’s offline copy. Try again from a supported browser.');
    }
  };

  const retrySyncNow = () => {
    retryCountRef.current = 0;
    setRetryTick((tick) => tick + 1);
  };

  useEffect(() => {
    const { theme } = personalization;
    document.documentElement.dataset.lifeosTheme = theme.mode;
    document.documentElement.dataset.lifeosBackground = theme.background;
    document.documentElement.dataset.lifeosDensity = theme.density;
    document.documentElement.dataset.lifeosTextSize = theme.textSize;
    document.documentElement.dataset.lifeosAnimations = theme.animations ? 'on' : 'off';
    document.documentElement.dataset.lifeosHighContrast = theme.highContrast ? 'on' : 'off';
    document.documentElement.style.setProperty('--lifeos-accent', theme.accentColor);
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', theme.accentColor);
  }, [personalization.theme]);

  useEffect(() => setWorkspaceTimePreferences(personalization.general), [personalization.general.timeZone, personalization.general.dateFormat, personalization.general.timeFormat]);

  const addNotification = useCallback((notification: Omit<LifeNotification, 'id' | 'createdAt'>) => {
    if (!intelligence.notificationCategories[notification.category] || notificationKeysRef.current.has(notification.sourceKey)) return;
    notificationKeysRef.current.add(notification.sourceKey);
    const createdAt = new Date().toISOString();
    const createdNotification: LifeNotification = { ...notification, id: `notification-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, createdAt };
    if (intelligence.popupNotifications && !/^(urgent-task:|event-reminder:|alarm:)/.test(notification.sourceKey)) setPopupNotification(createdNotification);
    setIntelligence((previous) => ({
      ...previous,
      notifications: previous.notifications.some((item) => item.sourceKey === notification.sourceKey)
        ? previous.notifications
        : [...previous.notifications, createdNotification].slice(-200),
    }));
    if (intelligence.browserNotifications && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification(notification.title, { body: notification.description, tag: notification.sourceKey }); } catch { /* In-app history remains available. */ }
    }
  }, [intelligence.browserNotifications, intelligence.notificationCategories, intelligence.popupNotifications]);

  useEffect(() => {
    if (!popupNotification) return;
    const timer = window.setTimeout(() => setPopupNotification(null), 7000);
    return () => window.clearTimeout(timer);
  }, [popupNotification]);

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
      if (intelligence.popupNotifications) setActiveReminderTask(taskToRemind);

      const audioContext = audioContextRef.current;
      if (intelligence.alarmSound === 'device' && deviceAudioRef.current) {
        deviceAudioRef.current.currentTime = 0;
        void deviceAudioRef.current.play().catch(() => undefined);
      } else if (intelligence.alarmSound !== 'silent' && audioContext?.state === 'running') {
        playUrgentRingtone(audioContext, intelligence.alarmSound === 'gentle' || intelligence.alarmSound === 'digital' ? intelligence.alarmSound : 'lifeos');
      } else if (intelligence.alarmSound !== 'silent' && audioContext?.state === 'suspended') {
        void audioContext
          .resume()
          .then(() => playUrgentRingtone(audioContext, intelligence.alarmSound === 'gentle' || intelligence.alarmSound === 'digital' ? intelligence.alarmSound : 'lifeos'))
          .catch((error: unknown) => console.error('Unable to play the urgent task ringtone.', error));
      }

      addNotification({ sourceKey: `urgent-task:${reminderId}`, category: 'tasks', title: 'Urgent task due', description: taskToRemind.title });
    };

    checkUrgentReminders();
    const reminderInterval = window.setInterval(checkUrgentReminders, 1000);
    return () => window.clearInterval(reminderInterval);
  }, [activeReminderTask, tasks, addNotification, intelligence.popupNotifications, intelligence.alarmSound]);

  useEffect(() => {
    const checkEventReminders = () => {
      if (activeEventReminder && intelligence.popupNotifications) return;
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
      if (intelligence.popupNotifications) setActiveEventReminder(event);
      addNotification({ sourceKey: `event-reminder:${event.id}:${today}`, category: 'calendar', title: 'Upcoming LifeOS event', description: `${event.title} starts at ${event.startTime}.` });
    };

    checkEventReminders();
    const interval = window.setInterval(checkEventReminders, 15_000);
    return () => window.clearInterval(interval);
  }, [activeEventReminder, events, addNotification, intelligence.popupNotifications]);

  useEffect(() => {
    if (!isWorkspaceReady) return;
    const checkAlarms = () => {
      if (activeInAppAlarm) return;
      const now = Date.now();
      const today = getKenyaDateKey(new Date(now));
      const weekday = new Date(`${today}T12:00:00+03:00`).getDay();
      const clock = getKenyaClockKey(new Date(now));
      const alarm = intelligence.alarms.find((item) => item.enabled && (
        (item.snoozedUntil && Date.parse(item.snoozedUntil) <= now) ||
        (!item.snoozedUntil && item.weekdays.includes(weekday) && item.time <= clock && item.lastTriggeredDate !== today)
      ));
      if (!alarm) return;
      setActiveInAppAlarm(alarm.id);
      addNotification({ sourceKey: `alarm:${alarm.id}:${today}:${alarm.snoozedUntil ?? ''}`, category: 'tasks', title: 'LifeOS alarm', description: alarm.label });
    };
    checkAlarms();
    const timer = window.setInterval(checkAlarms, 1000);
    return () => window.clearInterval(timer);
  }, [isWorkspaceReady, activeInAppAlarm, intelligence.alarms, intelligence.alarmSound, addNotification]);

  useEffect(() => {
    if (!activeInAppAlarm || intelligence.alarmSound === 'silent') return;
    if (intelligence.alarmSound === 'device' && deviceAudioRef.current) {
      const audio = deviceAudioRef.current;
      audio.loop = true;
      audio.currentTime = 0;
      void audio.play().catch(() => undefined);
      return () => { audio.pause(); audio.loop = false; audio.currentTime = 0; };
    }
    const tone = intelligence.alarmSound === 'gentle' || intelligence.alarmSound === 'digital' ? intelligence.alarmSound : 'lifeos';
    const play = () => {
      try {
        const context = audioContextRef.current ?? new AudioContext();
        audioContextRef.current = context;
        if (context.state === 'running') playUrgentRingtone(context, tone);
        else if (context.state === 'suspended') void context.resume().then(() => playUrgentRingtone(context, tone)).catch(() => undefined);
      } catch { /* Browser audio policies may block sound until the user interacts. */ }
    };
    play();
    const timer = window.setInterval(play, 3500);
    return () => window.clearInterval(timer);
  }, [activeInAppAlarm, intelligence.alarmSound, deviceSoundName]);

  const finishAlarm = (snooze = false) => {
    const alarm = intelligence.alarms.find((item) => item.id === activeInAppAlarm);
    if (!alarm) { setActiveInAppAlarm(null); return; }
    const now = Date.now();
    setIntelligence((previous) => ({ ...previous, alarms: previous.alarms.map((item) => item.id !== alarm.id ? item : snooze
      ? { ...item, snoozedUntil: new Date(now + 5 * 60_000).toISOString() }
      : { ...item, lastTriggeredDate: getKenyaDateKey(new Date(now)), snoozedUntil: undefined }) }));
    setActiveInAppAlarm(null);
  };

  const previewAlarmSound = () => {
    if (intelligence.alarmSound === 'silent') return;
    if (intelligence.alarmSound === 'device' && deviceAudioRef.current) {
      const audio = deviceAudioRef.current;
      audio.loop = false; audio.currentTime = 0; void audio.play().catch(() => undefined);
      return;
    }
    try {
      const AudioContextConstructor = window.AudioContext;
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') audioContextRef.current = new AudioContextConstructor();
      const context = audioContextRef.current;
      const tone = intelligence.alarmSound === 'gentle' || intelligence.alarmSound === 'digital' ? intelligence.alarmSound : 'lifeos';
      if (context.state === 'suspended') void context.resume().then(() => playUrgentRingtone(context, tone)).catch(() => undefined);
      else playUrgentRingtone(context, tone);
    } catch (error) {
      console.error('Unable to preview the LifeOS chime.', error);
    }
  };

  const handleSelectDeviceSound = async (file: File | null) => {
    if (!authUser?.id) { setDeviceSoundError('Sign in to save a device sound to this browser profile.'); return; }
    setDeviceSoundError('');
    if (!file) {
      try {
        await clearLocalAlarmSound(authUser.id);
        if (deviceAudioUrlRef.current) URL.revokeObjectURL(deviceAudioUrlRef.current);
        deviceAudioUrlRef.current = null;
        deviceAudioRef.current = null;
        setDeviceSoundName('');
        setIntelligence((previous) => ({ ...previous, alarmSound: previous.alarmSound === 'device' ? 'lifeos' : previous.alarmSound }));
      } catch (error) { console.error('Unable to remove the device alarm sound.', error); }
      return;
    }
    const allowedAudioFile = file.type.startsWith('audio/') || /\.(mp3|wav|ogg|oga|m4a|aac|webm)$/i.test(file.name);
    if (!allowedAudioFile || file.size > 5 * 1024 * 1024) {
      setDeviceSoundError('Choose an audio file up to 5 MB (MP3, WAV, OGG, M4A, AAC, or WebM).');
      return;
    }
    const probeUrl = URL.createObjectURL(file);
    try {
      const duration = await new Promise<number>((resolve, reject) => {
        const probe = new Audio();
        probe.onloadedmetadata = () => resolve(probe.duration);
        probe.onerror = () => reject(new Error('This audio file could not be opened by the browser.'));
        probe.src = probeUrl;
      });
      if (!Number.isFinite(duration) || duration > 30) throw new Error('Choose an audio clip that is 30 seconds or shorter.');
      await writeLocalAlarmSound({ userId: authUser.id, name: file.name, type: file.type || 'audio/*', blob: file });
      if (deviceAudioUrlRef.current) URL.revokeObjectURL(deviceAudioUrlRef.current);
      const url = URL.createObjectURL(file);
      deviceAudioUrlRef.current = url;
      deviceAudioRef.current = new Audio(url);
      deviceAudioRef.current.preload = 'auto';
      setDeviceSoundName(file.name);
      setIntelligence((previous) => ({ ...previous, alarmSound: 'device' }));
      if (deviceAudioRef.current) void deviceAudioRef.current.play().catch(() => undefined);
    } catch (error) {
      setDeviceSoundError(error instanceof Error ? error.message : 'LifeOS could not use that audio file.');
    } finally { URL.revokeObjectURL(probeUrl); }
  };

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
    const deletedUserId = authUser?.id;
    await deleteLifeOSAccount(authToken);
    if (deletedUserId) await clearOfflineWorkspace(deletedUserId).catch(() => undefined);
    resetWorkspace();
    setAuthToken(null);
    setAuthUser(null);
    setCurrentTab('Dashboard');
    setIsLoadingState(false);
    setPersistenceError('');
  };

  const handleSelectNavTab = (tab: NavItem) => {
    window.history.pushState({ lifeosTab: tab }, '', hashForTab(tab));
    setCurrentTab(tab);
    setPersonalization((previous) => ({
      ...previous,
      interactionCounts: { ...previous.interactionCounts, [tab]: Math.min(10_000, (previous.interactionCounts[tab] ?? 0) + 1) },
    }));
  };

  const completeAuthentication = (token: string, user: AuthUser) => {
    resetWorkspace();
    setAuthNotice('');
    setIsLoadingState(true);
    setAuthToken(token);
    setAuthUser(user);
  };

  const handleLogin = async (email: string, password: string) => {
    if (logoutInFlightRef.current) await logoutInFlightRef.current.catch(() => undefined);
    const result = await login(email, password);
    completeAuthentication(result.token, result.user);
  };

  const handleRegister = async (name: string, email: string, password: string, profileAnswers: LifeProfile): Promise<RegistrationResult> => {
    return register(name, email, password, profileAnswers);
  };

  const finishPasswordRecovery = () => {
    setIsPasswordRecovery(false);
    window.history.replaceState(null, '', window.location.pathname);
    if (authToken) void logout(authToken).catch(() => undefined);
    resetWorkspace();
    setAuthToken(null);
    setAuthUser(null);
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
        setAuthNotice('');
      })
      .catch(() => setPersistenceError('LifeOS could not sign out. Check the connection and try again.'));
  };

  useEffect(() => {
    if (!authUser?.id || !authTokenRef.current || !isWorkspaceReady || isLoadingState) return;
    let hasSignedOut = false;
    let inactivityTimer: number | null = null;
    const signOutForSecurity = (reason: 'idle' | 'background') => {
      if (hasSignedOut) return;
      const token = authTokenRef.current;
      if (!token) return;
      hasSignedOut = true;
      if (inactivityTimer !== null) window.clearTimeout(inactivityTimer);

      const snapshot = currentWorkspaceRef.current;
      if (snapshot && authUser.id) {
        const serialized = JSON.stringify(snapshot);
        const pendingSync = isOfflineChangePending(serialized, workspaceBaselineRef.current, pendingOfflineRef.current);
        void writeOfflineWorkspace({ userId: authUser.id, state: snapshot, revision: workspaceRevisionRef.current, pendingSync, savedLocallyAt: new Date().toISOString() })
          .catch(() => setPersistenceError('Your latest changes could not be saved to this browser before sign-out.'));
      }

      resetWorkspace();
      setAuthToken(null);
      setAuthUser(null);
      setIsLoadingState(false);
      setCurrentTab('Dashboard');
      setAuthNotice(reason === 'idle'
        ? 'You were signed out after 5 minutes without activity. Sign in to continue.'
        : 'You were signed out when LifeOS moved to the background. Sign in to continue.');

      const signOutRequest = logout(token);
      logoutInFlightRef.current = signOutRequest;
      void signOutRequest.catch(() => undefined).finally(() => {
        if (logoutInFlightRef.current === signOutRequest) logoutInFlightRef.current = null;
      });
    };
    const resetInactivityTimer = () => {
      if (inactivityTimer !== null) window.clearTimeout(inactivityTimer);
      inactivityTimer = window.setTimeout(() => signOutForSecurity('idle'), 5 * 60_000);
    };
    const handleActivity = () => resetInactivityTimer();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') signOutForSecurity('background');
      else resetInactivityTimer();
    };

    if (document.visibilityState === 'hidden') signOutForSecurity('background');
    else resetInactivityTimer();
    document.addEventListener('pointerdown', handleActivity, { passive: true });
    document.addEventListener('pointermove', handleActivity, { passive: true });
    document.addEventListener('keydown', handleActivity);
    document.addEventListener('touchstart', handleActivity, { passive: true });
    document.addEventListener('wheel', handleActivity, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (inactivityTimer !== null) window.clearTimeout(inactivityTimer);
      document.removeEventListener('pointerdown', handleActivity);
      document.removeEventListener('pointermove', handleActivity);
      document.removeEventListener('keydown', handleActivity);
      document.removeEventListener('touchstart', handleActivity);
      document.removeEventListener('wheel', handleActivity);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [authUser?.id, isWorkspaceReady, isLoadingState]);

  return (
    <>
      {(shouldShowStartupScreen || !minimumLoadingTimeElapsed) && (
        <div className="lifeos-startup-overlay" role="status" aria-live="polite">
          <div className="lifeos-startup-card">
            <LifeOSLogo size={58} className="lifeos-startup-logo" />
            <strong>LifeOS</strong>
            <span>{authToken ? 'Preparing your secure workspace' : 'Preparing your personal workspace'}</span>
            <div className="lifeos-startup-progress" aria-hidden="true"><i /></div>
            <small>Personal systems. Clearer days.</small>
          </div>
        </div>
      )}
      <AuthModal
        isOpen={isAuthReady && (!authToken || isPasswordRecovery)}
        sessionNotice={authNotice}
        onLogin={handleLogin}
        onRegister={handleRegister}
        recoveryMode={isPasswordRecovery}
        onRequestPasswordReset={requestPasswordReset}
        onUpdatePassword={updateAccountPassword}
        onPasswordRecoveryComplete={finishPasswordRecovery}
      />
      <InstallPwaButton />
      <PwaLifecycle />
      {popupNotification && intelligence.popupNotifications && (
        <div className="lifeos-notification-popup" role="status"><span className="notification-popup-icon" aria-hidden="true">✦</span><span className="notification-popup-copy"><strong>{popupNotification.title}</strong><small>{popupNotification.description}</small></span><button type="button" onClick={() => { setIsNotificationsOpen(true); setPopupNotification(null); }}>View</button><button type="button" className="notification-popup-close" onClick={() => setPopupNotification(null)} aria-label="Dismiss notification">×</button></div>
      )}
      {persistenceError && (
        <div className="fixed bottom-16 left-1/2 z-[80] -translate-x-1/2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xl" role="alert">
          {persistenceError}
          {hasSyncConflict && <><button type="button" className="ml-3 underline" onClick={handleExportWorkspace}>Export offline copy</button><button type="button" className="ml-3 underline" onClick={() => void keepOfflineWorkspace()}>Replace server with offline copy</button><button type="button" className="ml-3 underline" onClick={reloadLatestWorkspace}>Use server copy</button></>}
          {!hasSyncConflict && isOnline && hasPendingSync && <button type="button" className="ml-3 underline" onClick={retrySyncNow}>Retry sync</button>}
        </div>
      )}
      {taskActionMessage && (
        <div className="fixed bottom-16 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-3 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xl" role="alert">
          {taskActionMessage}
          <button type="button" onClick={() => setTaskActionMessage('')} aria-label="Dismiss task message">×</button>
        </div>
      )}
      <Suspense fallback={<div className="app-loading-screen" role="status">Opening your LifeOS workspace…</div>}>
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
        onPreviewAlarmSound={previewAlarmSound}
        deviceSoundName={deviceSoundName}
        deviceSoundError={deviceSoundError}
        onSelectDeviceSound={(file) => void handleSelectDeviceSound(file)}
        personalization={personalization}
        onUpdatePersonalization={setPersonalization}
        onExportWorkspace={handleExportWorkspace}
        onClearOfflineCopy={clearThisDeviceCopy}
        onDeleteAccount={handleDeleteAccount}
        onSaveSettings={saveSettingsNow}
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
        userEmail={authUser?.email ?? ''}
        onRequestPasswordReset={requestPasswordReset}
        onUpdateProfile={handleUpdateProfile}
        isDashboardLoading={!isAuthReady || (Boolean(authToken) && isLoadingState)}
        isOnline={isOnline}
        syncStatus={hasSyncConflict ? 'conflict' : !isOnline ? (hasPendingSync ? 'offline-pending' : 'offline') : isLoadingState ? 'syncing' : hasPendingSync ? 'pending' : 'saved'}
      />
      </Suspense>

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
      {activeInAppAlarm && (
        <div className="lifeos-alarm-backdrop" role="presentation">
          <section className="lifeos-alarm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="lifeos-alarm-title">
            <span className="lifeos-alarm-mark" aria-hidden="true">◷</span>
            <p>LifeOS alarm</p>
            <h2 id="lifeos-alarm-title">{intelligence.alarms.find((item) => item.id === activeInAppAlarm)?.label ?? 'Alarm'}</h2>
            <div><button type="button" className="alarm-snooze-button" onClick={() => finishAlarm(true)}>Snooze 5 min</button><button type="button" className="alarm-stop-button" onClick={() => finishAlarm(false)}>Stop alarm</button></div>
          </section>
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
        profileRole={profile.role}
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
