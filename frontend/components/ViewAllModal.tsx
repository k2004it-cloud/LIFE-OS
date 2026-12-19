import React, { useEffect, useState } from 'react';
import { X, Plus, Calendar, CheckSquare, Flame, CreditCard, Trash2, Check, Bell, Target, ChevronDown } from 'lucide-react';
import { Task, CalendarEvent, Habit, FinancialData, Goal, Priority } from '../types';
import { findOverlappingEvent, validateEventTime } from '../calendarValidation';
import { formatKenyaDate, formatKenyaTime, getKenyaDateKey } from '../kenyaTime';
import { getFinanceSummary, getGoalProgress, getHabitAnalytics, getTaskDueAtOnDate, isTaskCompletedOnDate } from '../data/moduleMetrics';

export type ModalType = 'calendar' | 'tasks' | 'habits' | 'finance' | 'goals' | null;

const starterIdeas: Record<string, { tasks: string[]; habits: string[]; goals: string[] }> = {
  Student: { tasks: ['Review class notes', 'Finish an assignment', 'Prepare for an exam'], habits: ['Read for 20 minutes', 'Plan tomorrow’s study session', 'Take a screen break'], goals: ['Complete a course', 'Build a weekly study routine'] },
  Employee: { tasks: ['Review today’s priorities', 'Prepare for a meeting', 'Send a follow-up'], habits: ['Plan the workday', 'Take a movement break', 'Review tomorrow’s priorities'], goals: ['Build a new work skill', 'Improve work-life balance'] },
  'Self-employed': { tasks: ['Plan client work', 'Send an invoice', 'Review this week’s progress'], habits: ['Plan the day', 'Follow up with a client', 'Review business spending'], goals: ['Grow my client base', 'Build a consistent routine'] },
  'Business owner': { tasks: ['Review business priorities', 'Follow up with a customer', 'Check weekly finances'], habits: ['Review key numbers', 'Plan tomorrow’s priorities', 'Take a proper break'], goals: ['Grow my business', 'Build an emergency fund'] },
  'Parent or caregiver': { tasks: ['Plan family appointments', 'Prepare for tomorrow', 'Check in with someone I support'], habits: ['Take a few minutes for myself', 'Plan the week', 'Take a short walk'], goals: ['Create more family time', 'Build a self-care routine'] },
  'Retired or exploring': { tasks: ['Plan an activity', 'Make an appointment', 'Spend time on a personal project'], habits: ['Read for 20 minutes', 'Take a daily walk', 'Connect with someone'], goals: ['Learn something new', 'Build a healthy routine'] },
  Other: { tasks: ['Plan my next priority', 'Take care of an important task', 'Review my day'], habits: ['Plan tomorrow', 'Take a short break', 'Write down one thing I did well'], goals: ['Build a routine that works for me', 'Make progress on a personal goal'] },
};

interface ViewAllModalProps {
  type: ModalType;
  profileRole?: string;
  onClose: () => void;
  // Data & Handlers
  tasks: Task[];
  onToggleTask: (id: string) => void;
  onToggleTaskSubtask: (taskId: string, subtaskId: string) => void;
  onAddTask: (task: Omit<Task, 'id'>) => void;
  onDeleteTask: (id: string) => void;
  onUpdateTask?: (task: Task) => void;

  events: CalendarEvent[];
  onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  onUpdateEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;

  habits: Habit[];
  onToggleHabitToday: (id: string) => void;
  onAddHabit?: (habit: Omit<Habit, 'id'>) => void;
  onDeleteHabit?: (id: string) => void;

  finance: FinancialData;
  onUpdateFinance?: (finance: FinancialData) => void;
  goals?: Goal[];
  onAddGoal?: (goal: Omit<Goal, 'id'>) => void;
  onDeleteGoal?: (id: string) => void;
  onUpdateGoal?: (goal: Goal) => void;
}

export const ViewAllModal: React.FC<ViewAllModalProps> = ({
  type,
  profileRole = '',
  onClose,
  tasks,
  onToggleTask,
  onToggleTaskSubtask,
  onAddTask,
  onDeleteTask,
  onUpdateTask,
  events,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
  habits,
  onToggleHabitToday,
  onAddHabit,
  onDeleteHabit,
  finance,
  onUpdateFinance,
  goals,
  onAddGoal,
  onDeleteGoal,
  onUpdateGoal,
}) => {
  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>('Normal');
  const [newTaskReminderEnabled, setNewTaskReminderEnabled] = useState(false);
  const [newTaskDueAt, setNewTaskDueAt] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('');
  const [newTaskTags, setNewTaskTags] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');
  const [newTaskEstimatedMinutes, setNewTaskEstimatedMinutes] = useState('30');
  const [newTaskRecurrence, setNewTaskRecurrence] = useState<Task['recurrence']>('none');
  const [newTaskRecurrenceUntil, setNewTaskRecurrenceUntil] = useState('');
  const [newTaskSubtasks, setNewTaskSubtasks] = useState('');
  const [newTaskDependsOn, setNewTaskDependsOn] = useState<string[]>([]);
  const [newTaskGoalId, setNewTaskGoalId] = useState('');
  const [newTaskMilestoneId, setNewTaskMilestoneId] = useState('');
  const [taskFormError, setTaskFormError] = useState('');

  // New event form state
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDescription, setNewEventDescription] = useState('');
  const [newEventLocation, setNewEventLocation] = useState('');
  const [newEventCategory, setNewEventCategory] = useState('');
  const [newEventStart, setNewEventStart] = useState('10:00');
  const [newEventEnd, setNewEventEnd] = useState('11:00');
  const [newEventColor, setNewEventColor] = useState<'blue' | 'green' | 'purple' | 'orange'>('blue');
  const [newEventDate, setNewEventDate] = useState(getKenyaDateKey());
  const [newEventRecurrence, setNewEventRecurrence] = useState<CalendarEvent['recurrence']>('none');
  const [newEventRecurrenceUntil, setNewEventRecurrenceUntil] = useState('');
  const [newEventReminderMinutes, setNewEventReminderMinutes] = useState('0');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventFormError, setEventFormError] = useState('');
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('');
  const [newHabitFrequency, setNewHabitFrequency] = useState<Habit['frequency']>('daily');
  const [newHabitPreferredTime, setNewHabitPreferredTime] = useState('');
  const [newTransactionType, setNewTransactionType] = useState<'income' | 'expense'>('expense');
  const [newTransactionAmount, setNewTransactionAmount] = useState('');
  const [newTransactionDescription, setNewTransactionDescription] = useState('');
  const [newTransactionCategory, setNewTransactionCategory] = useState('');
  const [newTransactionDate, setNewTransactionDate] = useState(getKenyaDateKey());
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [financeFormError, setFinanceFormError] = useState('');
  const [newBudgetMonth, setNewBudgetMonth] = useState(getKenyaDateKey().slice(0, 7));
  const [newBudgetCategory, setNewBudgetCategory] = useState('');
  const [newBudgetAmount, setNewBudgetAmount] = useState('');
  const [newContributionGoalId, setNewContributionGoalId] = useState('');
  const [newContributionAmount, setNewContributionAmount] = useState('');
  const [newContributionDate, setNewContributionDate] = useState(getKenyaDateKey());
  const [newContributionNote, setNewContributionNote] = useState('');
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalType, setNewGoalType] = useState<Goal['type']>('degree');
  const [newGoalTargetDate, setNewGoalTargetDate] = useState('');
  const [newGoalTargetValue, setNewGoalTargetValue] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState('');
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [goalFormError, setGoalFormError] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');
  const [editingTaskDetailsId, setEditingTaskDetailsId] = useState<string | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [taskSearch, setTaskSearch] = useState('');
  const [taskFilter, setTaskFilter] = useState<'all' | 'open' | 'completed' | 'overdue' | 'blocked'>('all');

  useEffect(() => {
    if (!type) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [type, onClose]);

  if (!type) return null;
  const financeSummary = getFinanceSummary(finance);
  const currentMonth = getKenyaDateKey().slice(0, 7);
  const todayKey = getKenyaDateKey();
  const ideas = starterIdeas[profileRole] ?? starterIdeas.Other;
  const availableIdeas = (kind: keyof typeof ideas, existing: string[]) => ideas[kind].filter((idea) => !existing.some((item) => item.trim().toLowerCase() === idea.toLowerCase()));
  const visibleTasks = tasks
    .filter((task) => {
      const completed = isTaskCompletedOnDate(task, todayKey);
      if (taskFilter === 'open' && completed) return false;
      if (taskFilter === 'completed' && !completed) return false;
      if (taskFilter === 'overdue') {
        const due = getTaskDueAtOnDate(task, todayKey);
        if (completed || !due || due.getTime() >= Date.now()) return false;
      }
      if (taskFilter === 'blocked' && !(task.dependsOn ?? []).some((id) => {
        const dependency = tasks.find((item) => item.id === id);
        return dependency && !isTaskCompletedOnDate(dependency, todayKey);
      })) return false;
      const query = taskSearch.trim().toLowerCase();
      return !query || [task.title, task.description, task.category, task.notes, ...(task.tags ?? [])]
        .some((value) => value?.toLowerCase().includes(query));
    })
    .sort((left, right) => {
      const leftDue = left.dueAt ? Date.parse(left.dueAt) : Number.POSITIVE_INFINITY;
      const rightDue = right.dueAt ? Date.parse(right.dueAt) : Number.POSITIVE_INFINITY;
      return leftDue - rightDue;
    });

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const dueDate = newTaskDueAt ? new Date(newTaskDueAt) : null;
    if (newTaskDueAt && (!dueDate || Number.isNaN(dueDate.getTime()))) {
      setTaskFormError('Choose a valid due date and time.');
      return;
    }
    if (newTaskReminderEnabled && (!dueDate || dueDate <= new Date())) {
      setTaskFormError('Choose a future date and time for the reminder.');
      return;
    }
    if (newTaskRecurrence !== 'none' && !dueDate) {
      setTaskFormError('Set a due date and time before making a task recurring.');
      return;
    }
    if (newTaskRecurrenceUntil && newTaskDueAt && newTaskRecurrenceUntil < newTaskDueAt.slice(0, 10)) {
      setTaskFormError('The recurrence end date must be on or after the first due date.');
      return;
    }
    const estimatedMinutes = Number(newTaskEstimatedMinutes);
    if (!Number.isFinite(estimatedMinutes) || estimatedMinutes < 1) {
      setTaskFormError('Enter an estimated duration of at least one minute.');
      return;
    }

    onAddTask({
      title: newTaskTitle.trim(),
      completed: false,
      priority: newTaskPriority,
      reminderEnabled: (newTaskPriority === 'High' || newTaskPriority === 'Urgent') && newTaskReminderEnabled,
      ...(dueDate ? { dueAt: dueDate.toISOString() } : {}),
      ...(newTaskDescription.trim() ? { description: newTaskDescription.trim() } : {}),
      ...(newTaskCategory.trim() ? { category: newTaskCategory.trim() } : {}),
      ...(newTaskTags.trim() ? { tags: newTaskTags.split(',').map((tag) => tag.trim()).filter(Boolean) } : {}),
      ...(newTaskNotes.trim() ? { notes: newTaskNotes.trim() } : {}),
      estimatedMinutes,
      recurrence: newTaskRecurrence,
      ...(newTaskRecurrence !== 'none' && newTaskRecurrenceUntil ? { recurrenceUntil: newTaskRecurrenceUntil } : {}),
      ...(newTaskSubtasks.trim() ? {
        subtasks: newTaskSubtasks.split(/\r?\n/).map((title) => title.trim()).filter(Boolean)
          .map((title, index) => ({ id: `subtask-${Date.now()}-${index}`, title, completed: false })),
      } : {}),
      ...(newTaskDependsOn.length ? { dependsOn: newTaskDependsOn } : {}),
      ...(newTaskGoalId ? { goalId: newTaskGoalId } : {}),
      ...(newTaskGoalId && newTaskMilestoneId ? { milestoneId: newTaskMilestoneId } : {}),
    });
    setNewTaskTitle('');
    setNewTaskReminderEnabled(false);
    setNewTaskDueAt('');
    setNewTaskDescription('');
    setNewTaskCategory('');
    setNewTaskTags('');
    setNewTaskNotes('');
    setNewTaskEstimatedMinutes('30');
    setNewTaskRecurrence('none');
    setNewTaskRecurrenceUntil('');
    setNewTaskSubtasks('');
    setNewTaskDependsOn([]);
    setNewTaskGoalId('');
    setNewTaskMilestoneId('');
    setTaskFormError('');
  };

  const handleSaveTaskDetails = (event: React.FormEvent<HTMLFormElement>, task: Task) => {
    event.preventDefault();
    if (!onUpdateTask) return;
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim();
    const rawDueAt = String(form.get('dueAt') ?? '');
    const dueDate = rawDueAt ? new Date(rawDueAt) : null;
    const estimatedMinutes = Number(form.get('estimatedMinutes'));
    const priority = String(form.get('priority') ?? 'Normal') as Priority;
    const recurrence = String(form.get('recurrence') ?? 'none') as Task['recurrence'];
    const recurrenceUntil = String(form.get('recurrenceUntil') ?? '');
    if (!title || !Number.isFinite(estimatedMinutes) || estimatedMinutes < 1 || (rawDueAt && (!dueDate || Number.isNaN(dueDate.getTime())))) {
      setTaskFormError('Enter a title, valid due date, and estimate of at least one minute.');
      return;
    }
    if (recurrence !== 'none' && !dueDate) {
      setTaskFormError('A recurring task needs a due date and time.');
      return;
    }
    if (recurrenceUntil && dueDate && recurrenceUntil < dueDate.toISOString().slice(0, 10)) {
      setTaskFormError('The recurrence end date must be on or after the first due date.');
      return;
    }
    const reminderEnabled = form.get('reminderEnabled') === 'on' && (priority === 'High' || priority === 'Urgent');
    if (reminderEnabled && (!dueDate || dueDate <= new Date())) {
      setTaskFormError('Choose a future due date for the reminder.');
      return;
    }
    onUpdateTask({
      ...task,
      title,
      priority,
      estimatedMinutes,
      recurrence,
      ...(dueDate ? { dueAt: dueDate.toISOString() } : { dueAt: undefined }),
      ...(recurrence !== 'none' && recurrenceUntil ? { recurrenceUntil } : { recurrenceUntil: undefined }),
      reminderEnabled,
      category: String(form.get('category') ?? '').trim() || undefined,
      description: String(form.get('description') ?? '').trim() || undefined,
      notes: String(form.get('notes') ?? '').trim() || undefined,
      tags: String(form.get('tags') ?? '').split(',').map((tag) => tag.trim()).filter(Boolean),
    });
    setEditingTaskDetailsId(null);
    setTaskFormError('');
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;
    const timeError = validateEventTime(newEventStart, newEventEnd);
    if (timeError) {
      setEventFormError(timeError);
      return;
    }
    if (newEventRecurrence !== 'none' && newEventRecurrenceUntil && newEventRecurrenceUntil < newEventDate) {
      setEventFormError('The recurrence end date must be on or after the event date.');
      return;
    }
    const overlaps = findOverlappingEvent(
      events,
      newEventDate,
      newEventStart,
      newEventEnd,
      newEventRecurrence,
      newEventRecurrenceUntil || undefined,
    );
    if (overlaps) {
      setEventFormError(`This overlaps "${overlaps.title}" (${overlaps.startTime}-${overlaps.endTime}).`);
      return;
    }
    onAddEvent({
      title: newEventTitle.trim(),
      startTime: newEventStart,
      endTime: newEventEnd,
      color: newEventColor,
      date: newEventDate,
      ...(newEventDescription.trim() ? { description: newEventDescription.trim() } : {}),
      ...(newEventLocation.trim() ? { location: newEventLocation.trim() } : {}),
      ...(newEventCategory.trim() ? { category: newEventCategory.trim() } : {}),
      recurrence: newEventRecurrence,
      ...(newEventRecurrence !== 'none' && newEventRecurrenceUntil ? { recurrenceUntil: newEventRecurrenceUntil } : {}),
      ...(Number(newEventReminderMinutes) > 0 ? { reminderMinutesBefore: Number(newEventReminderMinutes) } : {}),
    });
    setNewEventTitle('');
    setNewEventDescription('');
    setEventFormError('');
  };

  const handleUpdateEvent = (event: React.FormEvent<HTMLFormElement>, existing: CalendarEvent) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get('title') ?? '').trim();
    const date = String(form.get('date') ?? '');
    const startTime = String(form.get('startTime') ?? '');
    const endTime = String(form.get('endTime') ?? '');
    const recurrence = String(form.get('recurrence') ?? 'none') as CalendarEvent['recurrence'];
    const recurrenceUntil = String(form.get('recurrenceUntil') ?? '');
    const reminderMinutesBefore = Number(form.get('reminderMinutesBefore') ?? 0);
    const timeError = validateEventTime(startTime, endTime);
    if (!title || !date || timeError) {
      setEventFormError(timeError ?? 'Enter an event title and date.');
      return;
    }
    if (recurrenceUntil && recurrenceUntil < date) {
      setEventFormError('The recurrence end date must be on or after the event date.');
      return;
    }
    const overlaps = findOverlappingEvent(
      events.filter((item) => item.id !== existing.id),
      date,
      startTime,
      endTime,
      recurrence,
      recurrenceUntil || undefined,
    );
    if (overlaps) {
      setEventFormError(`This overlaps "${overlaps.title}" (${overlaps.startTime}-${overlaps.endTime}).`);
      return;
    }
    onUpdateEvent({
      ...existing,
      title,
      date,
      startTime,
      endTime,
      recurrence,
      ...(recurrenceUntil ? { recurrenceUntil } : { recurrenceUntil: undefined }),
      ...(reminderMinutesBefore > 0 ? { reminderMinutesBefore } : { reminderMinutesBefore: undefined }),
      category: String(form.get('category') ?? '').trim() || undefined,
      location: String(form.get('location') ?? '').trim() || undefined,
      description: String(form.get('description') ?? '').trim() || undefined,
    });
    setEditingEventId(null);
    setEventFormError('');
  };

  const handleCreateTransaction = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(newTransactionAmount);
    if (!Number.isFinite(amount) || amount <= 0 || !newTransactionDescription.trim() || !newTransactionCategory.trim() || !newTransactionDate) {
      setFinanceFormError('Enter a positive amount, description, category, and date.');
      return;
    }
    const existingTransactions = finance.transactions ?? [];
    const updatedTransaction = {
        id: editingTransactionId ?? `transaction-${Date.now()}`,
        type: newTransactionType,
        amount,
        currency: finance.currency,
        description: newTransactionDescription.trim(),
        category: newTransactionCategory.trim(),
        date: newTransactionDate,
        createdAt: existingTransactions.find((transaction) => transaction.id === editingTransactionId)?.createdAt ?? new Date().toISOString(),
      };
    onUpdateFinance?.({
      ...finance,
      transactions: editingTransactionId
        ? existingTransactions.map((transaction) => transaction.id === editingTransactionId ? updatedTransaction : transaction)
        : [...existingTransactions, updatedTransaction],
    });
    setEditingTransactionId(null);
    setNewTransactionAmount('');
    setNewTransactionDescription('');
    setNewTransactionCategory('');
    setFinanceFormError('');
  };

  const handleSaveBudget = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(newBudgetAmount);
    if (!Number.isFinite(amount) || amount <= 0 || !newBudgetCategory.trim() || !/^\d{4}-\d{2}$/.test(newBudgetMonth)) {
      setFinanceFormError('Enter a valid budget month, category, and positive amount.');
      return;
    }
    const budgets = finance.budgets ?? [];
    const existing = budgets.find((budget) => budget.month === newBudgetMonth && budget.category.toLowerCase() === newBudgetCategory.trim().toLowerCase());
    onUpdateFinance?.({
      ...finance,
      budgets: existing
        ? budgets.map((budget) => budget.id === existing.id ? { ...budget, amount } : budget)
        : [...budgets, { id: `budget-${Date.now()}`, month: newBudgetMonth, category: newBudgetCategory.trim(), amount }],
    });
    setNewBudgetAmount('');
    setNewBudgetCategory('');
    setFinanceFormError('');
  };

  const handleAddContribution = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(newContributionAmount);
    if (!newContributionGoalId || !Number.isFinite(amount) || amount <= 0 || !newContributionDate) {
      setFinanceFormError('Choose a savings goal, positive amount, and date.');
      return;
    }
    onUpdateFinance?.({
      ...finance,
      contributions: [...(finance.contributions ?? []), {
        id: `contribution-${Date.now()}`,
        goalId: newContributionGoalId,
        amount,
        date: newContributionDate,
        ...(newContributionNote.trim() ? { note: newContributionNote.trim() } : {}),
      }],
    });
    setNewContributionAmount('');
    setNewContributionNote('');
    setFinanceFormError('');
  };

  const handleCreateGoal = (event: React.FormEvent) => {
    event.preventDefault();
    const targetValue = Number(newGoalTargetValue);
    if (!newGoalTitle.trim() || (newGoalType === 'savings' && (!Number.isFinite(targetValue) || targetValue <= 0))) {
      setGoalFormError('Enter a goal title and a positive savings target.');
      return;
    }
    onAddGoal?.({
      title: newGoalTitle.trim(),
      type: newGoalType,
      percentage: 0,
      ...(newGoalTargetDate ? { targetDate: newGoalTargetDate } : {}),
      ...(newGoalCategory.trim() ? { category: newGoalCategory.trim() } : {}),
      ...(newGoalType === 'savings' ? { targetValue, targetUnit: finance.currency } : {}),
      milestones: [],
    });
    setNewGoalTitle('');
    setNewGoalTargetDate('');
    setNewGoalTargetValue('');
    setNewGoalCategory('');
    setGoalFormError('');
  };

  const addMilestone = (goal: Goal) => {
    if (!newMilestoneTitle.trim()) return;
    const milestones = [...(goal.milestones ?? []), {
      id: `milestone-${Date.now()}`,
      title: newMilestoneTitle.trim(),
      completed: false,
      linkedTaskIds: [],
    }];
    const updatedGoal = { ...goal, milestones };
    onUpdateGoal?.({ ...updatedGoal, percentage: getGoalProgress(updatedGoal, finance.contributions) });
    setNewMilestoneTitle('');
  };

  const toggleMilestone = (goal: Goal, milestoneId: string) => {
    const milestones = (goal.milestones ?? []).map((milestone) => milestone.id === milestoneId
      ? {
          ...milestone,
          completed: !milestone.completed,
          ...(!milestone.completed ? { completedAt: new Date().toISOString() } : { completedAt: undefined }),
        }
      : milestone);
    const updatedGoal = { ...goal, milestones };
    onUpdateGoal?.({ ...updatedGoal, percentage: getGoalProgress(updatedGoal, finance.contributions) });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        className="lifeos-view-modal-dialog w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-all-title"
      >
        {/* Header */}
        <div className="lifeos-view-modal-header p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            {type === 'calendar' && <Calendar className="w-5 h-5 text-blue-600" />}
            {type === 'tasks' && <CheckSquare className="w-5 h-5 text-blue-600" />}
            {type === 'habits' && <Flame className="w-5 h-5 text-emerald-600" />}
            {type === 'finance' && <CreditCard className="w-5 h-5 text-amber-600" />}
            {type === 'goals' && <Target className="w-5 h-5 text-indigo-600" />}

            <h3 id="view-all-title" className="text-base font-bold text-slate-900 capitalize">
              {type === 'calendar' && 'Full Schedule & Calendar'}
              {type === 'tasks' && 'All Tasks & Priorities'}
              {type === 'habits' && 'Habit Tracker Analytics'}
              {type === 'finance' && 'Financial Overview Details'}
              {type === 'goals' && 'Life Goals'}
            </h3>
          </div>

          <button
            onClick={onClose}
            aria-label="Close details"
            className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content based on type */}
        <div className="lifeos-view-modal-content p-6 overflow-y-auto space-y-6 flex-1">
          {/* 1. TASKS */}
          {type === 'tasks' && (
            <div>
              {/* Add Task Form */}
              <div className="starter-ideas" aria-label={`${profileRole || 'Personal'} task suggestions`}><span>Quick starts</span>{availableIdeas('tasks', tasks.map((task) => task.title)).map((idea) => <button type="button" key={idea} onClick={() => setNewTaskTitle(idea)}>{idea}</button>)}</div>
              <form onSubmit={handleCreateTask} className="flex flex-wrap gap-2 mb-6">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Add a new task..."
                  className="flex-1 min-w-[200px] text-xs sm:text-sm px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
                <select
                  value={newTaskPriority}
                  onChange={(e) => {
                    const priority = e.target.value as Priority;
                    setNewTaskPriority(priority);
                    setTaskFormError('');
                    if (priority !== 'High' && priority !== 'Urgent') {
                      setNewTaskReminderEnabled(false);
                    }
                  }}
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:border-blue-500"
                >
                  <option value="Urgent">Urgent</option>
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium</option>
                  <option value="Normal">Normal</option>
                  <option value="Low">Low</option>
                </select>
                <button
                  type="submit"
                  disabled={!newTaskTitle.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Task</span>
                </button>
                <input
                  type="datetime-local"
                  value={newTaskDueAt}
                  onChange={(event) => {
                    setNewTaskDueAt(event.target.value);
                    setTaskFormError('');
                  }}
                  aria-label="Task due date and time"
                  className="w-full sm:w-auto text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white"
                />
                <input
                  value={newTaskCategory}
                  onChange={(event) => setNewTaskCategory(event.target.value)}
                  placeholder="Category"
                  aria-label="Task category"
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl"
                />
                <input
                  type="number"
                  min="1"
                  value={newTaskEstimatedMinutes}
                  onChange={(event) => setNewTaskEstimatedMinutes(event.target.value)}
                  aria-label="Estimated minutes"
                  className="w-28 text-xs px-3 py-2 border border-slate-200 rounded-xl"
                />
                <select
                  value={newTaskRecurrence}
                  onChange={(event) => setNewTaskRecurrence(event.target.value as Task['recurrence'])}
                  aria-label="Task recurrence"
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="none">Does not repeat</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
                {newTaskRecurrence !== 'none' && (
                  <input
                    type="date"
                    value={newTaskRecurrenceUntil}
                    min={newTaskDueAt.slice(0, 10)}
                    onChange={(event) => setNewTaskRecurrenceUntil(event.target.value)}
                    aria-label="Repeat until"
                    className="text-xs px-3 py-2 border border-slate-200 rounded-xl"
                  />
                )}
                <input
                  value={newTaskTags}
                  onChange={(event) => setNewTaskTags(event.target.value)}
                  placeholder="Tags (comma separated)"
                  aria-label="Task tags"
                  className="flex-1 min-w-[180px] text-xs px-3 py-2 border border-slate-200 rounded-xl"
                />
                <fieldset className="max-h-28 min-w-[180px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 text-xs">
                  <legend className="px-1 text-slate-500">Dependencies</legend>
                  {tasks.filter((task) => !task.completed).map((task) => (
                    <label className="flex items-center gap-2 py-1" key={task.id}>
                      <input
                        type="checkbox"
                        checked={newTaskDependsOn.includes(task.id)}
                        onChange={(event) => setNewTaskDependsOn((previous) => event.target.checked
                          ? [...new Set([...previous, task.id])]
                          : previous.filter((id) => id !== task.id))}
                      />
                      <span className="truncate">{task.title}</span>
                    </label>
                  ))}
                  {!tasks.some((task) => !task.completed) && <span className="text-slate-400">No open tasks to depend on.</span>}
                </fieldset>
                <select
                  value={newTaskGoalId}
                  onChange={(event) => {
                    setNewTaskGoalId(event.target.value);
                    setNewTaskMilestoneId('');
                  }}
                  aria-label="Linked goal"
                  className="min-w-[160px] text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  <option value="">No linked goal</option>
                  {goals?.map((goal) => <option value={goal.id} key={goal.id}>{goal.title}</option>)}
                </select>
                {newTaskGoalId && (
                  <select
                    value={newTaskMilestoneId}
                    onChange={(event) => setNewTaskMilestoneId(event.target.value)}
                    aria-label="Linked goal milestone"
                    className="min-w-[160px] text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="">No linked milestone</option>
                    {goals?.find((goal) => goal.id === newTaskGoalId)?.milestones?.map((milestone) => (
                      <option value={milestone.id} key={milestone.id}>{milestone.title}</option>
                    ))}
                  </select>
                )}
                <textarea
                  value={newTaskDescription}
                  onChange={(event) => setNewTaskDescription(event.target.value)}
                  placeholder="Description"
                  aria-label="Task description"
                  rows={2}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl"
                />
                <textarea
                  value={newTaskSubtasks}
                  onChange={(event) => setNewTaskSubtasks(event.target.value)}
                  placeholder="Subtasks, one per line"
                  aria-label="Task subtasks"
                  rows={2}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl"
                />
                <textarea
                  value={newTaskNotes}
                  onChange={(event) => setNewTaskNotes(event.target.value)}
                  placeholder="Private notes"
                  aria-label="Task notes"
                  rows={2}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl"
                />
                {(newTaskPriority === 'High' || newTaskPriority === 'Urgent') && (
                  <div className="w-full rounded-xl border border-rose-100 bg-rose-50/70 p-3 space-y-2">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={newTaskReminderEnabled}
                        onChange={(e) => {
                          setNewTaskReminderEnabled(e.target.checked);
                          setTaskFormError('');
                        }}
                      />
                      <Bell className="w-4 h-4 text-rose-500" />
                      Play a ringtone reminder
                    </label>
                    {newTaskReminderEnabled && (
                      <p className="text-[11px] text-slate-500">
                        The ringtone plays at the task due time. Keep LifeOS open; desktop alerts require browser permission.
                      </p>
                    )}
                  </div>
                )}
                {taskFormError && <p role="alert" className="w-full text-xs font-medium text-rose-600">{taskFormError}</p>}
              </form>

              {/* Tasks List */}
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <input value={taskSearch} onChange={(event) => setTaskSearch(event.target.value)} placeholder="Search title, notes, tags..." aria-label="Search tasks" className="min-w-[180px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs" />
                <select value={taskFilter} onChange={(event) => setTaskFilter(event.target.value as typeof taskFilter)} aria-label="Filter tasks" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
                  <option value="all">All tasks</option>
                  <option value="open">Open</option>
                  <option value="completed">Completed</option>
                  <option value="overdue">Overdue</option>
                  <option value="blocked">Blocked</option>
                </select>
                <span className="text-xs text-slate-500">{visibleTasks.length} of {tasks.length}</span>
              </div>
              <div className="space-y-2">
                {visibleTasks.map((task) => (
                  (() => {
                    const isComplete = isTaskCompletedOnDate(task, todayKey);
                    const isExpanded = expandedTaskId === task.id;
                    return (
                  <div key={task.id} className="rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between gap-3 p-3">
                      <div className="flex min-w-0 flex-1 items-center gap-3 cursor-pointer" onClick={() => onToggleTask(task.id)}>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${isComplete ? 'bg-blue-600 text-white' : 'border-2 border-slate-300 bg-white'}`}>
                          {isComplete && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        {editingTaskId === task.id ? (
                          <input
                            autoFocus
                            value={editingTaskTitle}
                            onClick={(event) => event.stopPropagation()}
                            onChange={(event) => setEditingTaskTitle(event.target.value)}
                            onBlur={() => {
                              if (editingTaskTitle.trim()) onUpdateTask?.({ ...task, title: editingTaskTitle.trim() });
                              setEditingTaskId(null);
                            }}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') event.currentTarget.blur();
                              if (event.key === 'Escape') setEditingTaskId(null);
                            }}
                            className="min-w-0 flex-1 rounded-lg border border-blue-300 px-2 py-1 text-sm"
                          />
                        ) : (
                          <button
                            type="button"
                            onDoubleClick={() => {
                              setEditingTaskId(task.id);
                              setEditingTaskTitle(task.title);
                            }}
                            className={`truncate text-left text-sm ${isComplete ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}`}
                            title="Double-click to rename"
                          >
                            {task.title}
                          </button>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {task.reminderEnabled && task.dueAt && <span className="inline-flex items-center gap-1 text-xs text-rose-600"><Bell className="w-3 h-3" />{formatKenyaDate(new Date(task.dueAt))} {formatKenyaTime(new Date(task.dueAt))}</span>}
                        {task.priority && (
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                            task.priority === 'Urgent' ? 'bg-rose-100 text-rose-700'
                              : task.priority === 'High' ? 'bg-rose-50 text-rose-600'
                                : task.priority === 'Medium' || task.priority === 'Normal' ? 'bg-sky-50 text-sky-600'
                                  : 'bg-purple-50 text-purple-600'
                          }`}>{task.priority}</span>
                        )}
                        <button type="button" aria-expanded={isExpanded} aria-label={`${isExpanded ? 'Hide' : 'Show'} details for ${task.title}`} onClick={() => setExpandedTaskId(isExpanded ? null : task.id)} className="p-1 text-slate-500">
                          <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>
                        <button type="button" aria-label={`Delete ${task.title}`} onClick={() => onDeleteTask(task.id)} className="p-1 text-slate-400 hover:text-rose-500 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {isExpanded && (
                      <div className="space-y-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
                        {task.description && <p>{task.description}</p>}
                        {task.notes && <p><b>Notes:</b> {task.notes}</p>}
                        <div className="flex flex-wrap gap-2">
                          {task.category && <span>Category: {task.category}</span>}
                          {task.estimatedMinutes !== undefined && <span>Estimate: {task.estimatedMinutes} min</span>}
                          {task.recurrence && task.recurrence !== 'none' && <span>Repeats {task.recurrence}{task.recurrenceUntil ? ` until ${task.recurrenceUntil}` : ''}</span>}
                          {task.tags?.map((tag) => <span className="rounded-full bg-slate-100 px-2 py-0.5" key={tag}>{tag}</span>)}
                        </div>
                        {onUpdateTask && editingTaskDetailsId !== task.id && (
                          <button type="button" onClick={() => setEditingTaskDetailsId(task.id)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-600">Edit details</button>
                        )}
                        {onUpdateTask && editingTaskDetailsId === task.id && (
                          <form onSubmit={(event) => handleSaveTaskDetails(event, task)} className="grid grid-cols-1 gap-2 rounded-xl bg-white p-3 sm:grid-cols-2">
                            <input name="title" required defaultValue={task.title} aria-label="Task title" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                            <select name="priority" defaultValue={task.priority ?? 'Normal'} aria-label="Task priority" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs">
                              <option value="Urgent">Urgent</option><option value="High">High</option><option value="Medium">Medium</option><option value="Normal">Normal</option><option value="Low">Low</option>
                            </select>
                            <input
                              name="dueAt"
                              type="datetime-local"
                              defaultValue={task.dueAt ? new Date(new Date(task.dueAt).getTime() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : ''}
                              aria-label="Task due date and time"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"
                            />
                            <input name="estimatedMinutes" type="number" min="1" defaultValue={task.estimatedMinutes ?? 30} aria-label="Estimated minutes" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                            <select name="recurrence" defaultValue={task.recurrence ?? 'none'} aria-label="Task recurrence" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs">
                              <option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
                            </select>
                            <input name="recurrenceUntil" type="date" defaultValue={task.recurrenceUntil} aria-label="Task repeat until" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" />
                            <input name="category" defaultValue={task.category} placeholder="Category" aria-label="Task category" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                            <input name="tags" defaultValue={task.tags?.join(', ')} placeholder="Tags, comma separated" aria-label="Task tags" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                            <textarea name="description" defaultValue={task.description} placeholder="Description" aria-label="Task description" rows={2} className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                            <textarea name="notes" defaultValue={task.notes} placeholder="Notes" aria-label="Task notes" rows={2} className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                            <label className="flex items-center gap-2 text-xs">
                              <input name="reminderEnabled" type="checkbox" defaultChecked={task.reminderEnabled} />
                              Reminder for urgent/high priority tasks
                            </label>
                            <div className="flex gap-2">
                              <button type="submit" className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white">Save task</button>
                              <button type="button" onClick={() => setEditingTaskDetailsId(null)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs">Cancel</button>
                            </div>
                          </form>
                        )}
                        {(task.dependsOn?.length ?? 0) > 0 && (
                          <p><b>Depends on:</b> {task.dependsOn?.map((id) => tasks.find((item) => item.id === id)?.title ?? 'Removed task').join(', ')}</p>
                        )}
                        {(task.subtasks?.length ?? 0) > 0 && (
                          <div className="space-y-1">
                            <b>Subtasks</b>
                            {task.subtasks?.map((subtask) => (
                              <label className="flex items-center gap-2" key={subtask.id}>
                                <input type="checkbox" checked={subtask.completed} onChange={() => onToggleTaskSubtask(task.id, subtask.id)} />
                                <span className={subtask.completed ? 'line-through text-slate-400' : ''}>{subtask.title}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                    );
                  })()
                ))}
                {!visibleTasks.length && <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">{tasks.length ? 'No tasks match these filters.' : 'No tasks yet. Create one above to get started.'}</p>}
              </div>
            </div>
          )}

          {/* 2. CALENDAR */}
          {type === 'calendar' && (
            <div>
              {/* Add Event Form */}
              <form onSubmit={handleCreateEvent} className="p-4 bg-slate-50 rounded-2xl mb-6 space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Schedule New Event</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newEventTitle}
                    onChange={(e) => setNewEventTitle(e.target.value)}
                    placeholder="Event title (e.g. Lab Session)"
                    className="col-span-full text-xs sm:text-sm px-3.5 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                  />
                  <input value={newEventCategory} onChange={(event) => setNewEventCategory(event.target.value)} placeholder="Category" aria-label="Event category" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
                  <input value={newEventLocation} onChange={(event) => setNewEventLocation(event.target.value)} placeholder="Location (optional)" aria-label="Event location" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
                  <textarea value={newEventDescription} onChange={(event) => setNewEventDescription(event.target.value)} placeholder="Description (optional)" aria-label="Event description" rows={2} className="col-span-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
                  <div className="col-span-full flex items-center gap-2">
                    <span className="text-xs text-slate-500 w-12">Date:</span>
                    <input type="date" value={newEventDate} onChange={(event) => { setNewEventDate(event.target.value); setEventFormError(''); }} className="text-xs px-3 py-1.5 border border-slate-200 rounded-xl bg-white" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 w-12">Start:</span>
                    <input
                      type="time"
                      value={newEventStart}
                      onChange={(e) => { setNewEventStart(e.target.value); setEventFormError(''); }}
                      className="text-xs px-3 py-1.5 border border-slate-200 rounded-xl bg-white w-full"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    Repeat
                    <select
                      value={newEventRecurrence}
                      onChange={(event) => setNewEventRecurrence(event.target.value as CalendarEvent['recurrence'])}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5"
                    >
                      <option value="none">Never</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </label>
                  {newEventRecurrence !== 'none' && (
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                      Until
                      <input type="date" min={newEventDate} value={newEventRecurrenceUntil} onChange={(event) => setNewEventRecurrenceUntil(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5" />
                    </label>
                  )}
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    Reminder
                    <select value={newEventReminderMinutes} onChange={(event) => setNewEventReminderMinutes(event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5">
                      <option value="0">Off</option>
                      <option value="5">5 minutes before</option>
                      <option value="10">10 minutes before</option>
                      <option value="15">15 minutes before</option>
                      <option value="30">30 minutes before</option>
                    </select>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 w-12">End:</span>
                    <input
                      type="time"
                      value={newEventEnd}
                      onChange={(e) => { setNewEventEnd(e.target.value); setEventFormError(''); }}
                      className="text-xs px-3 py-1.5 border border-slate-200 rounded-xl bg-white w-full"
                    />
                  </div>
                  <div className="col-span-full flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>Tag Color:</span>
                      {(['blue', 'green', 'purple', 'orange'] as const).map((color) => (
                        <button
                          type="button"
                          key={color}
                          onClick={() => setNewEventColor(color)}
                          className={`w-5 h-5 rounded-full ${
                            color === 'blue'
                              ? 'bg-blue-500'
                              : color === 'green'
                              ? 'bg-emerald-500'
                              : color === 'purple'
                              ? 'bg-purple-500'
                              : 'bg-orange-500'
                          } ${newEventColor === color ? 'ring-2 ring-offset-2 ring-slate-800' : ''}`}
                        />
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={!newEventTitle.trim()}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Event</span>
                    </button>
                  </div>
                  {eventFormError && <p role="alert" className="col-span-full text-xs font-semibold text-rose-600">{eventFormError}</p>}
                </div>
              </form>

              {/* Event Timeline List */}
              <div className="space-y-3">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-slate-100 bg-white p-3.5 hover:shadow-xs transition-shadow"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className={`w-3 h-3 rounded-full ${ev.color === 'blue' ? 'bg-blue-500' : ev.color === 'green' ? 'bg-emerald-500' : ev.color === 'purple' ? 'bg-purple-500' : 'bg-orange-500'}`} />
                        <div>
                          <h4 className="text-sm font-bold text-slate-800">{ev.title}</h4>
                          <p className="text-xs font-semibold text-slate-400 font-mono mt-0.5">{ev.date ? `${ev.date} · ` : ''}{ev.startTime} - {ev.endTime}</p>
                          <p className="text-[11px] text-slate-500">{[ev.category, ev.location, ev.recurrence && ev.recurrence !== 'none' ? `Repeats ${ev.recurrence}` : '', ev.reminderMinutesBefore ? `Reminder ${ev.reminderMinutesBefore}m before` : ''].filter(Boolean).join(' · ')}</p>
                          {ev.description && <p className="text-xs text-slate-500">{ev.description}</p>}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button type="button" onClick={() => { setEditingEventId(editingEventId === ev.id ? null : ev.id); setEventFormError(''); }} className="text-xs font-semibold text-blue-600">
                          {editingEventId === ev.id ? 'Cancel' : 'Edit'}
                        </button>
                        <button type="button" aria-label={`Delete ${ev.title}`} onClick={() => onDeleteEvent(ev.id)} className="p-1.5 text-slate-300 hover:text-rose-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </div>
                    {editingEventId === ev.id && (
                      <form onSubmit={(event) => handleUpdateEvent(event, ev)} className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
                        <input name="title" required defaultValue={ev.title} aria-label="Event title" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                        <input name="date" type="date" required defaultValue={ev.date?.slice(0, 10)} aria-label="Event date" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" />
                        <input name="startTime" type="time" required defaultValue={ev.startTime} aria-label="Event start time" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" />
                        <input name="endTime" type="time" required defaultValue={ev.endTime} aria-label="Event end time" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" />
                        <input name="category" defaultValue={ev.category} placeholder="Category" aria-label="Event category" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                        <input name="location" defaultValue={ev.location} placeholder="Location" aria-label="Event location" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                        <select name="recurrence" defaultValue={ev.recurrence ?? 'none'} aria-label="Event recurrence" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs">
                          <option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
                        </select>
                        <input name="recurrenceUntil" type="date" defaultValue={ev.recurrenceUntil} aria-label="Repeat until" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" />
                        <select name="reminderMinutesBefore" defaultValue={ev.reminderMinutesBefore ?? 0} aria-label="Event reminder" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs">
                          <option value="0">No reminder</option><option value="5">5 minutes before</option><option value="10">10 minutes before</option><option value="15">15 minutes before</option><option value="30">30 minutes before</option>
                        </select>
                        <textarea name="description" defaultValue={ev.description} placeholder="Description" aria-label="Event description" rows={2} className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                        {eventFormError && <p role="alert" className="text-xs font-semibold text-rose-600 sm:col-span-2">{eventFormError}</p>}
                        <button type="submit" className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white sm:col-span-2">Save event</button>
                      </form>
                    )}
                  </div>
                ))}
                {!events.length && <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">No events scheduled. Create one above to plan your calendar.</p>}
              </div>
            </div>
          )}

          {/* 3. HABITS */}
          {type === 'habits' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                Track consistency, adjust daily completion, and build long-term momentum.
              </p>
              <div className="starter-ideas" aria-label={`${profileRole || 'Personal'} habit suggestions`}><span>Quick starts</span>{availableIdeas('habits', habits.map((habit) => habit.name)).map((idea) => <button type="button" key={idea} onClick={() => setNewHabitName(idea)}>{idea}</button>)}</div>
              <form
                className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!newHabitName.trim()) return;
                  onAddHabit?.({
                    name: newHabitName.trim(),
                    percentage: 0,
                    color: '#00d2b4',
                    streakDays: 0,
                    completedToday: false,
                    category: newHabitCategory.trim() || undefined,
                    frequency: newHabitFrequency,
                    startDate: getKenyaDateKey(),
                    trackingMethod: 'yes-no',
                    records: [],
                    ...(newHabitPreferredTime ? { preferredTime: newHabitPreferredTime } : {}),
                  });
                  setNewHabitName('');
                  setNewHabitCategory('');
                  setNewHabitPreferredTime('');
                }}
              >
                <input
                  value={newHabitName}
                  onChange={(event) => setNewHabitName(event.target.value)}
                  placeholder="Add a new habit..."
                  className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
                />
                <input
                  value={newHabitCategory}
                  onChange={(event) => setNewHabitCategory(event.target.value)}
                  placeholder="Category"
                  aria-label="Habit category"
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
                />
                <select
                  value={newHabitFrequency}
                  onChange={(event) => setNewHabitFrequency(event.target.value as Habit['frequency'])}
                  aria-label="Habit frequency"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="daily">Every day</option>
                  <option value="weekdays">Weekdays</option>
                  <option value="weekly">Weekly</option>
                </select>
                <input
                  type="time"
                  value={newHabitPreferredTime}
                  onChange={(event) => setNewHabitPreferredTime(event.target.value)}
                  aria-label="Habit scheduled time"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <button type="submit" disabled={!newHabitName.trim()} className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50">Add Habit</button>
              </form>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {habits.map((h) => (
                  (() => {
                    const analytics = getHabitAnalytics(h, new Date());
                    return (
                  <div key={h.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-bold text-slate-800">{h.name}</h4>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-slate-900">{analytics.weeklyConsistency ?? 0}% week</span>
                        {onDeleteHabit && (
                          <button type="button" aria-label={`Delete ${h.name}`} onClick={() => onDeleteHabit(h.id)} className="text-slate-400 hover:text-rose-500">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-3">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${analytics.weeklyConsistency ?? 0}%`, backgroundColor: h.color }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Streak: {analytics.currentStreak} days · {analytics.monthlyConsistency ?? 0}% this month</span>
                      <button
                        type="button"
                        aria-pressed={analytics.completedToday}
                        onClick={() => onToggleHabitToday(h.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold ${analytics.completedToday ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'}`}
                      >
                        {analytics.completedToday ? 'Completed today' : 'Mark today done'}
                      </button>
                    </div>
                  </div>
                    );
                  })()
                ))}
              </div>
            </div>
          )}

          {/* 4. FINANCE */}
          {type === 'finance' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-100">
                  <span className="text-xs text-blue-600 font-semibold">Total Income</span>
                  <p className="text-base sm:text-lg font-black text-blue-900 mt-1">{finance.currency} {financeSummary.income.toLocaleString()}</p>
                </div>
                <div className="p-4 rounded-2xl bg-orange-50 border border-orange-100">
                  <span className="text-xs text-orange-600 font-semibold">Total Expenses</span>
                  <p className="text-base sm:text-lg font-black text-orange-900 mt-1">{finance.currency} {financeSummary.expenses.toLocaleString()}</p>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                  <span className="text-xs text-emerald-600 font-semibold">Savings Goals</span>
                  <p className="text-base sm:text-lg font-black text-emerald-900 mt-1">{finance.currency} {financeSummary.savings.toLocaleString()}</p>
                </div>
                <div className="p-4 rounded-2xl bg-violet-50 border border-violet-100">
                  <span className="text-xs text-violet-600 font-semibold">Current Balance</span>
                  <p className="text-base sm:text-lg font-black text-violet-900 mt-1">{finance.currency} {financeSummary.currentBalance.toLocaleString()}</p>
                </div>
              </div>

              {onUpdateFinance && (
                <>
                  <form onSubmit={handleCreateTransaction} className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 sm:col-span-2">Record a transaction</h4>
                    <select aria-label="Transaction type" value={newTransactionType} onChange={(event) => setNewTransactionType(event.target.value as 'income' | 'expense')} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs">
                      <option value="expense">Expense</option><option value="income">Income</option>
                    </select>
                    <input type="number" min="0.01" step="0.01" required value={newTransactionAmount} onChange={(event) => setNewTransactionAmount(event.target.value)} placeholder="Amount" aria-label="Transaction amount" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                    <input required value={newTransactionDescription} onChange={(event) => setNewTransactionDescription(event.target.value)} placeholder="Description" aria-label="Transaction description" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                    <input required value={newTransactionCategory} onChange={(event) => setNewTransactionCategory(event.target.value)} placeholder="Category" aria-label="Transaction category" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                    <input required type="date" value={newTransactionDate} onChange={(event) => setNewTransactionDate(event.target.value)} aria-label="Transaction date" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" />
                    <button type="submit" className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white">{editingTransactionId ? 'Save transaction' : 'Add transaction'}</button>
                  </form>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Recent transactions</h4>
                    {(finance.transactions ?? []).slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 20).map((transaction) => (
                      <div key={transaction.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs">
                        <span className="min-w-0"><b>{transaction.description}</b><small className="block text-slate-500">{transaction.category} · {transaction.date}</small></span>
                        <span className={transaction.type === 'income' ? 'font-bold text-emerald-700' : 'font-bold text-rose-700'}>{transaction.type === 'income' ? '+' : '−'}{transaction.currency} {transaction.amount.toLocaleString()}</span>
                        <button
                          type="button"
                          aria-label={`Edit ${transaction.description}`}
                          onClick={() => {
                            setEditingTransactionId(transaction.id);
                            setNewTransactionType(transaction.type);
                            setNewTransactionAmount(String(transaction.amount));
                            setNewTransactionDescription(transaction.description);
                            setNewTransactionCategory(transaction.category);
                            setNewTransactionDate(transaction.date);
                          }}
                          className="text-xs font-semibold text-blue-600"
                        >Edit</button>
                        <button type="button" aria-label={`Delete ${transaction.description}`} onClick={() => onUpdateFinance({ ...finance, transactions: (finance.transactions ?? []).filter((item) => item.id !== transaction.id) })} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    ))}
                    {!finance.transactions?.length && <p className="text-xs text-slate-500">No transaction ledger entries yet.</p>}
                  </div>

                  <form onSubmit={handleSaveBudget} className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 sm:col-span-4">Monthly category budget</h4>
                    <input type="month" required value={newBudgetMonth} onChange={(event) => setNewBudgetMonth(event.target.value)} aria-label="Budget month" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" />
                    <input required value={newBudgetCategory} onChange={(event) => setNewBudgetCategory(event.target.value)} placeholder="Category" aria-label="Budget category" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                    <input type="number" min="0.01" step="0.01" required value={newBudgetAmount} onChange={(event) => setNewBudgetAmount(event.target.value)} placeholder="Budget amount" aria-label="Budget amount" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                    <button type="submit" className="rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white">Save budget</button>
                  </form>

                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Budget progress · {currentMonth}</h4>
                    {(finance.budgets ?? []).filter((budget) => budget.month === currentMonth).map((budget) => {
                      const spent = (finance.transactions ?? []).filter((transaction) => transaction.type === 'expense' && transaction.category.toLowerCase() === budget.category.toLowerCase() && transaction.date.slice(0, 7) === budget.month).reduce((sum, transaction) => sum + transaction.amount, 0);
                      const percentage = Math.min(100, Math.round((spent / budget.amount) * 100));
                      return (
                        <div key={budget.id} className="rounded-xl border border-slate-100 p-3">
                          <div className="flex justify-between text-xs"><b>{budget.category}</b><span>{finance.currency} {spent.toLocaleString()} / {budget.amount.toLocaleString()}</span></div>
                          <div className="mt-2 h-2 rounded-full bg-slate-100"><div className={`h-full rounded-full ${percentage >= (budget.warningThreshold ?? 80) ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${percentage}%` }} /></div>
                          <button type="button" onClick={() => onUpdateFinance({ ...finance, budgets: (finance.budgets ?? []).filter((item) => item.id !== budget.id) })} className="mt-2 text-[11px] text-slate-400 hover:text-rose-600">Remove budget</button>
                        </div>
                      );
                    })}
                    {!(finance.budgets ?? []).some((budget) => budget.month === currentMonth) && <p className="text-xs text-slate-500">No category budgets for this month.</p>}
                  </div>

                  {(goals ?? []).some((goal) => goal.type === 'savings') && (
                    <>
                      <form onSubmit={handleAddContribution} className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 sm:col-span-2">Add to a savings goal</h4>
                        <select required value={newContributionGoalId} onChange={(event) => setNewContributionGoalId(event.target.value)} aria-label="Savings goal" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs">
                          <option value="">Choose savings goal</option>
                          {goals?.filter((goal) => goal.type === 'savings').map((goal) => <option value={goal.id} key={goal.id}>{goal.title}</option>)}
                        </select>
                        <input type="number" min="0.01" step="0.01" required value={newContributionAmount} onChange={(event) => setNewContributionAmount(event.target.value)} placeholder="Amount" aria-label="Contribution amount" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                        <input type="date" required value={newContributionDate} onChange={(event) => setNewContributionDate(event.target.value)} aria-label="Contribution date" className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs" />
                        <input value={newContributionNote} onChange={(event) => setNewContributionNote(event.target.value)} placeholder="Note (optional)" aria-label="Contribution note" className="rounded-lg border border-slate-200 px-2 py-2 text-xs" />
                        <button type="submit" className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white sm:col-span-2">Record contribution</button>
                      </form>
                      {(finance.contributions ?? []).map((contribution) => (
                        <div key={contribution.id} className="flex items-center justify-between gap-2 text-xs">
                          <span>{goals?.find((goal) => goal.id === contribution.goalId)?.title ?? 'Removed goal'} · {contribution.date} {contribution.note ? `· ${contribution.note}` : ''}</span>
                          <b>{finance.currency} {contribution.amount.toLocaleString()}</b>
                          <button type="button" aria-label="Delete savings contribution" onClick={() => onUpdateFinance({ ...finance, contributions: (finance.contributions ?? []).filter((item) => item.id !== contribution.id) })} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      ))}
                    </>
                  )}
                  {financeFormError && <p role="alert" className="text-xs font-semibold text-rose-600">{financeFormError}</p>}

                  <form
                    className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-100 p-4 sm:grid-cols-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      const baseline = {
                        income: String(form.get('opening-income') ?? '0').trim(),
                        expenses: String(form.get('opening-expenses') ?? '0').trim(),
                        savings: String(form.get('opening-savings') ?? '0').trim(),
                        currentSavings: String(form.get('opening-balance') ?? '0').trim(),
                      };
                      if (Object.values(baseline).some((value) => !/^\d[\d,]*(\.\d{1,2})?$/.test(value) || Number(value.replace(/,/g, '')) < 0)) {
                        setFinanceFormError('Opening totals must be non-negative amounts with up to two decimals.');
                        return;
                      }
                      onUpdateFinance({ ...finance, ...baseline, legacySummary: baseline });
                      setFinanceFormError('');
                    }}
                  >
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 sm:col-span-2">Opening totals from before the ledger</h4>
                    <label className="text-xs font-semibold text-slate-600">Income<input name="opening-income" defaultValue={finance.legacySummary?.income ?? finance.income} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5" /></label>
                    <label className="text-xs font-semibold text-slate-600">Expenses<input name="opening-expenses" defaultValue={finance.legacySummary?.expenses ?? finance.expenses} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5" /></label>
                    <label className="text-xs font-semibold text-slate-600">Savings<input name="opening-savings" defaultValue={finance.legacySummary?.savings ?? finance.savings} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5" /></label>
                    <label className="text-xs font-semibold text-slate-600">Current balance<input name="opening-balance" defaultValue={finance.legacySummary?.currentSavings ?? finance.currentSavings} className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5" /></label>
                    <button type="submit" className="rounded-xl bg-slate-700 px-3 py-2 text-xs font-bold text-white sm:col-span-2">Save opening totals</button>
                  </form>

                  <div className="rounded-2xl border border-slate-100 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Monthly net flow</h4>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                      <span>Income <b className="block">{finance.currency} {financeSummary.monthlyIncome.toLocaleString()}</b></span>
                      <span>Expenses <b className="block">{finance.currency} {financeSummary.monthlyExpenses.toLocaleString()}</b></span>
                      {financeSummary.categoryExpenses.slice(0, 4).map((entry) => <span key={entry.category}>{entry.category}<b className="block">{finance.currency} {entry.amount.toLocaleString()}</b></span>)}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
          {type === 'goals' && (
            <div className="space-y-3">
              {onAddGoal && (
                <>
                <div className="starter-ideas" aria-label={`${profileRole || 'Personal'} goal suggestions`}><span>Quick starts</span>{availableIdeas('goals', goals?.map((goal) => goal.title) ?? []).map((idea) => <button type="button" key={idea} onClick={() => setNewGoalTitle(idea)}>{idea}</button>)}</div>
                <form onSubmit={handleCreateGoal} className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 sm:col-span-2">Create a goal</h4>
                  <input required value={newGoalTitle} onChange={(event) => setNewGoalTitle(event.target.value)} placeholder="Goal title" aria-label="Goal title" className="rounded-lg border border-slate-200 px-3 py-2 text-xs" />
                  <select value={newGoalType} onChange={(event) => setNewGoalType(event.target.value as Goal['type'])} aria-label="Goal type" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
                    <option value="degree">Personal / learning</option><option value="savings">Savings</option>
                  </select>
                  <input value={newGoalCategory} onChange={(event) => setNewGoalCategory(event.target.value)} placeholder="Category" aria-label="Goal category" className="rounded-lg border border-slate-200 px-3 py-2 text-xs" />
                  <input type="date" value={newGoalTargetDate} onChange={(event) => setNewGoalTargetDate(event.target.value)} aria-label="Goal target date" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
                  {newGoalType === 'savings' && <input type="number" min="0.01" step="0.01" required value={newGoalTargetValue} onChange={(event) => setNewGoalTargetValue(event.target.value)} placeholder={`Target (${finance.currency})`} aria-label="Savings goal target amount" className="rounded-lg border border-slate-200 px-3 py-2 text-xs" />}
                  <button type="submit" className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white">Create goal</button>
                  {goalFormError && <p role="alert" className="text-xs font-semibold text-rose-600 sm:col-span-2">{goalFormError}</p>}
                </form>
                </>
              )}
              {goals?.map((goal) => (
                <div
                  key={goal.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-800">{goal.title}</h4>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-indigo-600">{getGoalProgress(goal, finance.contributions)}%</span>
                      {onDeleteGoal && <button type="button" aria-label={`Delete ${goal.title}`} onClick={() => onDeleteGoal(goal.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>}
                    </div>
                  </div>
                  <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${getGoalProgress(goal, finance.contributions)}%` }} />
                  </div>
                  <p className="mb-3 text-xs text-slate-500">{goal.type === 'savings' && goal.targetValue ? `${finance.currency} ${(finance.contributions ?? []).filter((entry) => entry.goalId === goal.id).reduce((sum, entry) => sum + entry.amount, 0).toLocaleString()} of ${goal.targetValue.toLocaleString()} saved` : goal.description || goal.category || 'Break this goal into clear milestones.'}</p>
                  {(goal.milestones ?? []).map((milestone) => (
                    <div className="mb-2 rounded-xl bg-white p-3" key={milestone.id}>
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                        <input type="checkbox" checked={milestone.completed} onChange={() => toggleMilestone(goal, milestone.id)} />
                        <span className={milestone.completed ? 'line-through text-slate-400' : ''}>{milestone.title}</span>
                      </label>
                      {(milestone.linkedTaskIds?.length ?? 0) > 0 && (
                        <small className="ml-6 mt-1 block text-slate-500">
                          Linked tasks: {milestone.linkedTaskIds?.map((id) => tasks.find((task) => task.id === id)?.title ?? 'Removed task').join(', ')}
                        </small>
                      )}
                    </div>
                  ))}
                  {onUpdateGoal && (
                    <form className="mt-3 flex gap-2" onSubmit={(event) => { event.preventDefault(); addMilestone(goal); }}>
                      <input value={newMilestoneTitle} onChange={(event) => setNewMilestoneTitle(event.target.value)} placeholder={`Add milestone to ${goal.title}`} aria-label={`New milestone for ${goal.title}`} className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
                      <button type="submit" disabled={!newMilestoneTitle.trim()} className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">Add milestone</button>
                    </form>
                  )}
                </div>
              ))}
              {!goals?.length && <p className="text-xs text-slate-500">No goals yet. Create one above and break it into milestones.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
