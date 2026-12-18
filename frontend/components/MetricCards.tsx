import React from 'react';
import { Check, Calendar, Target, Wallet } from 'lucide-react';

interface MetricCardsProps {
  tasksTodayCount?: number;
  upcomingEventsCount?: number;
  goalProgressPercent?: number;
  monthlySavingsAmount?: string;
}

export const MetricCards: React.FC<MetricCardsProps> = ({
  tasksTodayCount = 12,
  upcomingEventsCount = 3,
  goalProgressPercent = 85,
  monthlySavingsAmount = 'KSh 12,450',
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Tasks Today (Blue) */}
      <div className="relative rounded-2xl p-5 overflow-hidden text-white shadow-md bg-gradient-to-br from-[#0088ff] to-[#0055dd] flex flex-col justify-between min-h-[125px] group hover:shadow-lg hover:brightness-105 transition-all duration-300">
        <div className="flex items-start justify-between relative z-10">
          {/* Frosted Icon Badge */}
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/25 shadow-inner">
            <Check className="w-5 h-5 stroke-[2.5]" />
          </div>

          <div className="text-right">
            <div className="text-2xl lg:text-3xl font-extrabold tracking-tight">
              {tasksTodayCount}
            </div>
            <div className="flex items-center justify-end gap-2 mt-0.5">
              <span className="text-xs text-blue-100 font-medium">Tasks Today</span>
              <span className="text-[11px] font-bold text-emerald-300">↑ +20%</span>
            </div>
          </div>
        </div>

        {/* Neon Spline Wave at bottom */}
        <div className="absolute inset-x-0 bottom-0 h-12 pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
          <svg className="w-full h-full" viewBox="0 0 300 60" preserveAspectRatio="none" fill="none">
            <path
              d="M0 45 C 50 15, 100 55, 150 30 C 200 5, 250 50, 300 25"
              stroke="#67e8f9"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="filter drop-shadow-[0_0_6px_rgba(103,232,249,0.8)]"
            />
          </svg>
        </div>
      </div>

      {/* 2. Upcoming Events (Purple) */}
      <div className="relative rounded-2xl p-5 overflow-hidden text-white shadow-md bg-gradient-to-br from-[#6f2dbd] to-[#450970] flex flex-col justify-between min-h-[125px] group hover:shadow-lg hover:brightness-105 transition-all duration-300">
        <div className="flex items-start justify-between relative z-10">
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/25 shadow-inner">
            <Calendar className="w-5 h-5" />
          </div>

          <div className="text-right">
            <div className="text-2xl lg:text-3xl font-extrabold tracking-tight">
              {upcomingEventsCount}
            </div>
            <div className="flex items-center justify-end gap-2 mt-0.5">
              <span className="text-xs text-purple-200 font-medium">Upcoming Events</span>
              <span className="text-[11px] font-bold text-emerald-300">↑ +0%</span>
            </div>
          </div>
        </div>

        {/* Neon Wave */}
        <div className="absolute inset-x-0 bottom-0 h-12 pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
          <svg className="w-full h-full" viewBox="0 0 300 60" preserveAspectRatio="none" fill="none">
            <path
              d="M0 35 C 60 55, 120 15, 180 40 C 230 60, 270 20, 300 35"
              stroke="#e879f9"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="filter drop-shadow-[0_0_6px_rgba(232,121,249,0.8)]"
            />
          </svg>
        </div>
      </div>

      {/* 3. Goal Progress (Emerald) */}
      <div className="relative rounded-2xl p-5 overflow-hidden text-white shadow-md bg-gradient-to-br from-[#00b074] to-[#007f5f] flex flex-col justify-between min-h-[125px] group hover:shadow-lg hover:brightness-105 transition-all duration-300">
        <div className="flex items-start justify-between relative z-10">
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/25 shadow-inner">
            <Target className="w-5 h-5" />
          </div>

          <div className="text-right">
            <div className="text-2xl lg:text-3xl font-extrabold tracking-tight">
              {goalProgressPercent}%
            </div>
            <div className="flex items-center justify-end gap-2 mt-0.5">
              <span className="text-xs text-emerald-100 font-medium">Goal Progress</span>
              <span className="text-[11px] font-bold text-emerald-200">↑ +5%</span>
            </div>
          </div>
        </div>

        {/* Neon Wave */}
        <div className="absolute inset-x-0 bottom-0 h-12 pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
          <svg className="w-full h-full" viewBox="0 0 300 60" preserveAspectRatio="none" fill="none">
            <path
              d="M0 40 C 70 20, 130 50, 190 25 C 240 5, 275 45, 300 28"
              stroke="#4ade80"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="filter drop-shadow-[0_0_6px_rgba(74,222,128,0.8)]"
            />
          </svg>
        </div>
      </div>

      {/* 4. This Month (Orange) */}
      <div className="relative rounded-2xl p-5 overflow-hidden text-white shadow-md bg-gradient-to-br from-[#f8961e] to-[#e85d04] flex flex-col justify-between min-h-[125px] group hover:shadow-lg hover:brightness-105 transition-all duration-300">
        <div className="flex items-start justify-between relative z-10">
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center text-white border border-white/25 shadow-inner">
            <Wallet className="w-5 h-5" />
          </div>

          <div className="text-right">
            <div className="text-xl sm:text-2xl lg:text-[26px] font-extrabold tracking-tight">
              {monthlySavingsAmount}
            </div>
            <div className="flex items-center justify-end gap-2 mt-0.5">
              <span className="text-xs text-orange-100 font-medium">This Month</span>
              <span className="text-[11px] font-bold text-yellow-200">↑ +12%</span>
            </div>
          </div>
        </div>

        {/* Neon Wave */}
        <div className="absolute inset-x-0 bottom-0 h-12 pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
          <svg className="w-full h-full" viewBox="0 0 300 60" preserveAspectRatio="none" fill="none">
            <path
              d="M0 45 C 50 15, 120 50, 180 30 C 230 15, 270 45, 300 20"
              stroke="#fef08a"
              strokeWidth="2.5"
              strokeLinecap="round"
              className="filter drop-shadow-[0_0_6px_rgba(254,240,138,0.8)]"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};
