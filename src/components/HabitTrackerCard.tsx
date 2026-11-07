import React from 'react';
import { BarChart2, ArrowRight } from 'lucide-react';
import { Habit } from '../types';

interface HabitTrackerCardProps {
  habits: Habit[];
  onViewStats?: () => void;
  onHabitClick?: (habit: Habit) => void;
}

export const HabitTrackerCard: React.FC<HabitTrackerCardProps> = ({
  habits,
  onViewStats,
  onHabitClick,
}) => {
  // SVG Radial Ring helper
  const renderRadialRing = (percentage: number, color: string) => {
    const radius = 26;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div className="relative w-16 h-16 sm:w-18 sm:h-18 flex items-center justify-center">
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 64 64">
          {/* Background Track */}
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="4"
          />
          {/* Progress Arc */}
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>

        {/* Center Percentage */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-xs sm:text-sm font-extrabold text-slate-800 tracking-tight tabular-nums">
            {percentage}%
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50/80 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600">
            <BarChart2 className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 tracking-tight">
            Habit Tracker
          </h3>
        </div>

        <button
          onClick={onViewStats}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 group transition-colors cursor-pointer"
        >
          <span>View Stats</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* 4 Radial Gauges Row */}
      <div className="grid grid-cols-4 gap-2 pt-2">
        {habits.map((habit) => (
          <div
            key={habit.id}
            onClick={() => onHabitClick && onHabitClick(habit)}
            className="flex flex-col items-center text-center cursor-pointer group"
          >
            {/* Donut Ring */}
            <div className="transform group-hover:scale-105 transition-transform duration-200">
              {renderRadialRing(habit.percentage, habit.color)}
            </div>

            {/* Label below */}
            <span className="text-xs font-medium text-slate-700 group-hover:text-blue-600 mt-2 truncate w-full transition-colors">
              {habit.name}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
