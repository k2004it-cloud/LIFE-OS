import React from 'react';
import { Calendar as CalendarIcon, ArrowRight } from 'lucide-react';
import { CalendarEvent } from '../types';

interface CalendarCardProps {
  events: CalendarEvent[];
  onViewAll?: () => void;
  onEventClick?: (event: CalendarEvent) => void;
}

export const CalendarCard: React.FC<CalendarCardProps> = ({
  events,
  onViewAll,
  onEventClick,
}) => {
  const dotColorClasses: Record<string, string> = {
    blue: 'bg-[#1d70f5]',
    green: 'bg-[#10b981]',
    purple: 'bg-[#9333ea]',
    orange: 'bg-[#f97316]',
  };

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50/80 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600">
            <CalendarIcon className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 tracking-tight">
            Your Calendar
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

      {/* Main Body */}
      <div className="flex items-stretch gap-4">
        {/* Left Date Box */}
        <div className="w-20 shrink-0 bg-[#eff5fc] rounded-2xl p-3 flex flex-col items-center justify-center text-center border border-blue-100/60 shadow-2xs">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Tue
          </span>
          <span className="text-[11px] font-semibold text-slate-500">
            Nov
          </span>
          <span className="text-3xl font-black text-[#0f1f45] my-0.5 leading-none">
            04
          </span>
          <span className="text-[11px] font-semibold text-slate-500">
            2025
          </span>
        </div>

        {/* Right Event Schedule */}
        <div className="flex-1 flex flex-col justify-center space-y-2.5">
          {events.map((event) => (
            <div
              key={event.id}
              onClick={() => onEventClick && onEventClick(event)}
              className="flex items-center gap-3 text-xs cursor-pointer group hover:bg-slate-50/80 p-1 rounded-lg transition-colors"
            >
              {/* Colored Dot */}
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-xs ${
                  dotColorClasses[event.color] || 'bg-blue-500'
                }`}
              />

              {/* Time Range */}
              <span className="font-semibold text-slate-800 text-[11px] w-20 shrink-0 tabular-nums">
                {event.startTime} - {event.endTime}
              </span>

              {/* Event Title */}
              <span className="font-medium text-slate-700 group-hover:text-blue-600 truncate transition-colors">
                {event.title}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
