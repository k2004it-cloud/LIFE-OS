import React, { useState } from 'react';
import { X, Plus, Calendar, CheckSquare, Flame, CreditCard, Trash2, Check } from 'lucide-react';
import { Task, CalendarEvent, Habit, FinancialData, Priority } from '../types';

export type ModalType = 'calendar' | 'tasks' | 'habits' | 'finance' | null;

interface ViewAllModalProps {
  type: ModalType;
  onClose: () => void;
  // Data & Handlers
  tasks: Task[];
  onToggleTask: (id: string) => void;
  onAddTask: (task: Omit<Task, 'id'>) => void;
  onDeleteTask: (id: string) => void;

  events: CalendarEvent[];
  onAddEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  onDeleteEvent: (id: string) => void;

  habits: Habit[];
  onUpdateHabitPercentage: (id: string, delta: number) => void;

  finance: FinancialData;
}

export const ViewAllModal: React.FC<ViewAllModalProps> = ({
  type,
  onClose,
  tasks,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  events,
  onAddEvent,
  onDeleteEvent,
  habits,
  onUpdateHabitPercentage,
  finance,
}) => {
  if (!type) return null;

  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>('Normal');

  // New event form state
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventStart, setNewEventStart] = useState('10:00');
  const [newEventEnd, setNewEventEnd] = useState('11:00');
  const [newEventColor, setNewEventColor] = useState<'blue' | 'green' | 'purple' | 'orange'>('blue');

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    onAddTask({
      title: newTaskTitle.trim(),
      completed: false,
      priority: newTaskPriority,
    });
    setNewTaskTitle('');
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;
    onAddEvent({
      title: newEventTitle.trim(),
      startTime: newEventStart,
      endTime: newEventEnd,
      color: newEventColor,
    });
    setNewEventTitle('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            {type === 'calendar' && <Calendar className="w-5 h-5 text-blue-600" />}
            {type === 'tasks' && <CheckSquare className="w-5 h-5 text-blue-600" />}
            {type === 'habits' && <Flame className="w-5 h-5 text-emerald-600" />}
            {type === 'finance' && <CreditCard className="w-5 h-5 text-amber-600" />}

            <h3 className="text-base font-bold text-slate-900 capitalize">
              {type === 'calendar' && 'Full Schedule & Calendar'}
              {type === 'tasks' && 'All Tasks & Priorities'}
              {type === 'habits' && 'Habit Tracker Analytics'}
              {type === 'finance' && 'Financial Overview Details'}
            </h3>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content based on type */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* 1. TASKS */}
          {type === 'tasks' && (
            <div>
              {/* Add Task Form */}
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
                  onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:border-blue-500"
                >
                  <option value="High">High Priority</option>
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
              </form>

              {/* Tasks List */}
              <div className="space-y-2">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors"
                  >
                    <div
                      className="flex items-center gap-3 flex-1 cursor-pointer"
                      onClick={() => onToggleTask(task.id)}
                    >
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                          task.completed
                            ? 'bg-blue-600 text-white'
                            : 'border-2 border-slate-300 bg-white'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span
                        className={`text-sm ${
                          task.completed ? 'line-through text-slate-400' : 'text-slate-800 font-medium'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {task.priority && (
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                            task.priority === 'High'
                              ? 'bg-rose-50 text-rose-600'
                              : task.priority === 'Normal'
                              ? 'bg-sky-50 text-sky-600'
                              : 'bg-purple-50 text-purple-600'
                          }`}
                        >
                          {task.priority}
                        </span>
                      )}
                      <button
                        onClick={() => onDeleteTask(task.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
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
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 w-12">Start:</span>
                    <input
                      type="text"
                      value={newEventStart}
                      onChange={(e) => setNewEventStart(e.target.value)}
                      placeholder="08:00"
                      className="text-xs px-3 py-1.5 border border-slate-200 rounded-xl bg-white w-full"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 w-12">End:</span>
                    <input
                      type="text"
                      value={newEventEnd}
                      onChange={(e) => setNewEventEnd(e.target.value)}
                      placeholder="10:00"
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
                </div>
              </form>

              {/* Event Timeline List */}
              <div className="space-y-3">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-100 bg-white hover:shadow-xs transition-shadow"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-3 h-3 rounded-full ${
                          ev.color === 'blue'
                            ? 'bg-blue-500'
                            : ev.color === 'green'
                            ? 'bg-emerald-500'
                            : ev.color === 'purple'
                            ? 'bg-purple-500'
                            : 'bg-orange-500'
                        }`}
                      />
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">{ev.title}</h4>
                        <p className="text-xs font-semibold text-slate-400 font-mono mt-0.5">
                          {ev.startTime} - {ev.endTime}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => onDeleteEvent(ev.id)}
                      className="p-1.5 text-slate-300 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. HABITS */}
          {type === 'habits' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                Track consistency, adjust daily completion, and build long-term momentum.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {habits.map((h) => (
                  <div key={h.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-bold text-slate-800">{h.name}</h4>
                      <span className="text-sm font-black text-slate-900">{h.percentage}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-3">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${h.percentage}%`, backgroundColor: h.color }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Streak: {h.streakDays} days 🔥</span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => onUpdateHabitPercentage(h.id, -5)}
                          className="w-6 h-6 rounded bg-white border border-slate-200 font-bold hover:bg-slate-100"
                        >
                          -
                        </button>
                        <button
                          onClick={() => onUpdateHabitPercentage(h.id, 5)}
                          className="w-6 h-6 rounded bg-white border border-slate-200 font-bold hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. FINANCE */}
          {type === 'finance' && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-100">
                  <span className="text-xs text-blue-600 font-semibold">Total Income</span>
                  <p className="text-base sm:text-lg font-black text-blue-900 mt-1">
                    {finance.currency} {finance.income}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-orange-50 border border-orange-100">
                  <span className="text-xs text-orange-600 font-semibold">Total Expenses</span>
                  <p className="text-base sm:text-lg font-black text-orange-900 mt-1">
                    {finance.currency} {finance.expenses}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                  <span className="text-xs text-emerald-600 font-semibold">Net Savings</span>
                  <p className="text-base sm:text-lg font-black text-emerald-900 mt-1">
                    {finance.currency} {finance.savings}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Monthly Trajectory
                </h4>
                <div className="space-y-2">
                  {finance.chartPoints.map((pt, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 text-xs">
                      <span className="font-semibold text-slate-700">{pt.label}</span>
                      <span className="font-bold text-blue-600 font-mono">
                        {finance.currency} {pt.amount.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
