import React, { useState, useEffect } from 'react';
import { Search, X, CheckSquare, Calendar, Flame, DollarSign, Target, ArrowRight } from 'lucide-react';
import { Task, CalendarEvent, Habit, Goal } from '../types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  events: CalendarEvent[];
  habits: Habit[];
  goals: Goal[];
  onSelectResult?: (type: string, id: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  tasks,
  events,
  habits,
  goals,
  onSelectResult,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredTasks = tasks.filter((t) =>
    t.title.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredEvents = events.filter((e) =>
    e.title.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredHabits = habits.filter((h) =>
    h.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredGoals = goals.filter((g) =>
    g.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const hasResults =
    filteredTasks.length > 0 ||
    filteredEvents.length > 0 ||
    filteredHabits.length > 0 ||
    filteredGoals.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Search LifeOS"
      >
        {/* Search Input Bar */}
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <Search className="w-5 h-5 text-blue-600 shrink-0" />
          <input
            type="text"
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search tasks, events, habits, or goals..."
            className="w-full text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="text-xs font-semibold px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
          >
            Esc
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-4 space-y-4">
          {!hasResults && (
            <div className="text-center py-8 text-slate-400 text-sm">
              No matching items found for "{searchTerm}"
            </div>
          )}

          {/* Tasks */}
          {filteredTasks.length > 0 && (
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-blue-500" />
                Tasks ({filteredTasks.length})
              </div>
              <div className="space-y-1">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => {
                      onSelectResult?.('task', task.id);
                      onClose();
                    }}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs"
                  >
                    <span className={task.completed ? 'line-through text-slate-400' : 'text-slate-700 font-medium'}>
                      {task.title}
                    </span>
                    {task.priority && (
                      <span className="text-[10px] font-semibold text-rose-500 bg-rose-50 px-2 py-0.5 rounded-full">
                        {task.priority}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Events */}
          {filteredEvents.length > 0 && (
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-purple-500" />
                Calendar ({filteredEvents.length})
              </div>
              <div className="space-y-1">
                {filteredEvents.map((event) => (
                  <div
                    key={event.id}
                    onClick={() => {
                      onSelectResult?.('event', event.id);
                      onClose();
                    }}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs"
                  >
                    <span className="text-slate-700 font-medium">{event.title}</span>
                    <span className="text-slate-400 text-[11px] font-mono">
                      {event.startTime} - {event.endTime}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Habits */}
          {filteredHabits.length > 0 && (
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-emerald-500" />
                Habits ({filteredHabits.length})
              </div>
              <div className="space-y-1">
                {filteredHabits.map((habit) => (
                  <div
                    key={habit.id}
                    onClick={() => {
                      onSelectResult?.('habit', habit.id);
                      onClose();
                    }}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs"
                  >
                    <span className="text-slate-700 font-medium">{habit.name}</span>
                    <span className="font-bold text-emerald-600">{habit.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Goals */}
          {filteredGoals.length > 0 && (
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-amber-500" />
                Goals ({filteredGoals.length})
              </div>
              <div className="space-y-1">
                {filteredGoals.map((goal) => (
                  <div
                    key={goal.id}
                    onClick={() => {
                      onSelectResult?.('goal', goal.id);
                      onClose();
                    }}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs"
                  >
                    <span className="text-slate-700 font-medium">{goal.title}</span>
                    <span className="font-bold text-blue-600">{goal.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
