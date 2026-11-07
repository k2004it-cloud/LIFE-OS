import React from 'react';
import { CreditCard, ArrowRight } from 'lucide-react';
import { FinancialData } from '../types';

interface FinancialOverviewCardProps {
  data: FinancialData;
  onViewDetails?: () => void;
}

export const FinancialOverviewCard: React.FC<FinancialOverviewCardProps> = ({
  data,
  onViewDetails,
}) => {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50/80 flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-blue-600">
            <CreditCard className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 tracking-tight">
            Financial Overview
          </h3>
        </div>

        <button
          onClick={onViewDetails}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 group transition-colors cursor-pointer"
        >
          <span>View Details</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Figures + Breakdown Legend */}
      <div className="flex items-start justify-between gap-2 mb-2">
        {/* Main Balance Figure */}
        <div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {data.currency} {data.currentSavings}
          </div>
          <div className="text-[11px] font-semibold text-emerald-500 mt-0.5">
            ↑ {data.monthGrowth}
          </div>
        </div>

        {/* Legend */}
        <div className="space-y-1 text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#1872f6]" />
            <span className="text-slate-500 text-[11px]">Income</span>
            <span className="font-bold text-slate-800 text-[11px] ml-auto">
              {data.currency} {data.income}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#f97316]" />
            <span className="text-slate-500 text-[11px]">Expenses</span>
            <span className="font-bold text-slate-800 text-[11px] ml-auto">
              {data.currency} {data.expenses}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#10b981]" />
            <span className="text-slate-500 text-[11px]">Savings</span>
            <span className="font-bold text-slate-800 text-[11px] ml-auto">
              {data.currency} {data.savings}
            </span>
          </div>
        </div>
      </div>

      {/* Smooth Ascending Spline Area Chart */}
      <div className="relative h-14 w-full pt-2">
        <svg
          className="w-full h-full overflow-visible"
          viewBox="0 0 320 60"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="financeAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Area Fill */}
          <path
            d="M 10 50 C 70 48, 120 40, 170 38 C 220 36, 260 22, 310 12 L 310 58 L 10 58 Z"
            fill="url(#financeAreaGradient)"
          />

          {/* Spline Curve Stroke */}
          <path
            d="M 10 50 C 70 48, 120 40, 170 38 C 220 36, 260 22, 310 12"
            fill="none"
            stroke="#1d72f5"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Dots on line */}
          <circle cx="10" cy="50" r="3.5" fill="#ffffff" stroke="#1d72f5" strokeWidth="2" />
          <circle cx="110" cy="42" r="3.5" fill="#ffffff" stroke="#1d72f5" strokeWidth="2" />
          <circle cx="210" cy="34" r="3.5" fill="#ffffff" stroke="#1d72f5" strokeWidth="2" />
          <circle cx="310" cy="12" r="4.5" fill="#1d72f5" stroke="#ffffff" strokeWidth="2" />
        </svg>
      </div>
    </div>
  );
};
