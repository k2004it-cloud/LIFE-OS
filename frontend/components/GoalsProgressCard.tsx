import React from 'react';
import { Trophy, GraduationCap, PiggyBank } from 'lucide-react';
import { Goal } from '../types';

interface GoalsProgressCardProps {
  goals: Goal[];
  onGoalClick?: (goal: Goal) => void;
}

export const GoalsProgressCard: React.FC<GoalsProgressCardProps> = ({
  goals,
  onGoalClick,
}) => {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50/80 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-md bg-amber-50 flex items-center justify-center text-amber-500">
          <Trophy className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-bold text-slate-900 tracking-tight">
          Goals Progress
        </h3>
      </div>

      {/* Goals List */}
      <div className="space-y-4 my-auto">
        {goals.map((goal) => (
          <div
            key={goal.id}
            onClick={() => onGoalClick && onGoalClick(goal)}
            className="flex items-center gap-3.5 group cursor-pointer"
          >
            {/* Goal Icon */}
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              {goal.type === 'degree' ? (
                <div className="w-8 h-8 rounded-lg bg-indigo-950 flex items-center justify-center text-indigo-200">
                  <GraduationCap className="w-5 h-5" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-lg bg-pink-100 flex items-center justify-center text-pink-500">
                  <PiggyBank className="w-5 h-5" />
                </div>
              )}
            </div>

            {/* Goal Info + Progress Bar */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold text-slate-800 truncate group-hover:text-blue-600 transition-colors">
                  {goal.title}
                </span>
                <span className="font-extrabold text-slate-900 ml-2 tabular-nums">
                  {goal.percentage}%
                </span>
              </div>

              {/* Progress Track */}
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${goal.percentage}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
