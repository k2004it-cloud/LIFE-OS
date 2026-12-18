import React from 'react';
import { CheckSquare, ArrowRight, Check } from 'lucide-react';
import { Priority, Task } from '../types';

interface TasksCardProps {
  tasks: Task[];
  onToggleTask: (id: string) => void;
  onViewAll?: () => void;
  onAddTask?: () => void;
}

export const TasksCard: React.FC<TasksCardProps> = ({
  tasks,
  onToggleTask,
  onViewAll,
}) => {
  const priorityBadgeStyles: Record<Priority, string> = {
    Urgent: 'bg-rose-100 text-rose-700 border border-rose-300/70',
    High: 'bg-rose-50 text-rose-500 border border-rose-200/50',
    Medium: 'bg-sky-50 text-sky-600 border border-sky-200/50',
    Normal: 'bg-sky-50 text-sky-600 border border-sky-200/50',
    Low: 'bg-purple-50 text-purple-600 border border-purple-200/50',
  };

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50/80 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600">
            <CheckSquare className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 tracking-tight">
            My Tasks
          </h3>
        </div>

        <button
          onClick={onViewAll}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 group transition-colors cursor-pointer"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Task List */}
      <div className="space-y-2.5">
        {tasks.map((task) => (
          <div
            key={task.id}
            onClick={() => onToggleTask(task.id)}
            className="flex items-center justify-between text-xs py-1 px-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              {/* Checkbox button */}
              <div
                className={`w-4 h-4 rounded-full flex items-center justify-center transition-all shrink-0 ${
                  task.completed
                    ? 'bg-[#1872f6] text-white shadow-xs'
                    : 'border-2 border-slate-300 group-hover:border-blue-400 bg-white'
                }`}
              >
                {task.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </div>

              {/* Title */}
              <span
                className={`truncate transition-all ${
                  task.completed
                    ? 'line-through text-slate-400'
                    : 'font-medium text-slate-700 group-hover:text-slate-900'
                }`}
              >
                {task.title}
              </span>
            </div>

            {/* Priority Badge */}
            {task.priority && (
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ml-2 ${
                  priorityBadgeStyles[task.priority]
                }`}
              >
                {task.priority}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
