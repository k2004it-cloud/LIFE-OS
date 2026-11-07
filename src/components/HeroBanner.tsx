import React from 'react';
import { CalendarCheck2 } from 'lucide-react';

interface HeroBannerProps {
  userName?: string;
  quote?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  userName = 'Vitalis',
  quote = '“A organised mind builds a successful life.”',
}) => {
  return (
    <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-700/20 bg-[#071330] min-h-[170px] flex items-center justify-between p-6 md:p-8 text-white select-none">
      {/* Background Graphic: Majestic Mountain Peak Silhouette at Dawn/Sunrise */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Sky gradient from deep twilight blue to sunrise orange glow */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#040e2b] via-[#0b1f4a] to-[#253966]" />

        {/* Sunrise Golden Warm Orb on Horizon */}
        <div className="absolute right-[25%] top-1/2 -translate-y-1/3 w-64 h-64 bg-gradient-to-r from-amber-400/40 via-orange-500/30 to-transparent rounded-full blur-3xl" />

        {/* Realistic mountain range silhouettes */}
        <svg
          className="absolute inset-0 w-full h-full object-cover"
          viewBox="0 0 1000 300"
          preserveAspectRatio="none"
          fill="none"
        >
          {/* Distant mountains */}
          <path
            d="M200 300 L380 180 L470 230 L590 140 L700 210 L820 160 L950 240 L1000 200 L1000 300 Z"
            fill="#122754"
            fillOpacity="0.6"
          />
          {/* Mid mountains with golden sunrise rim highlight */}
          <path
            d="M320 300 L440 190 L520 220 L600 165 L660 190 L760 145 L880 230 L1000 170 L1000 300 Z"
            fill="#0b1b3d"
            fillOpacity="0.8"
          />
          {/* Main rugged mountain summit where the person stands */}
          <path
            d="M400 300 L490 220 L530 180 L555 130 L585 185 L650 250 L750 300 Z"
            fill="#050d21"
          />

          {/* Silhouette of person standing on the peak with arms spread wide in triumph */}
          <g transform="translate(547, 95) scale(0.65)">
            {/* Head */}
            <circle cx="20" cy="8" r="5" fill="#030814" />
            {/* Torso */}
            <path d="M15 14 L25 14 L23 35 L17 35 Z" fill="#030814" />
            {/* Left Arm raised up and out */}
            <path d="M16 16 L2 4 L-5 1" stroke="#030814" strokeWidth="3" strokeLinecap="round" />
            {/* Right Arm raised up and out */}
            <path d="M24 16 L38 4 L45 1" stroke="#030814" strokeWidth="3" strokeLinecap="round" />
            {/* Left Leg */}
            <path d="M17 35 L12 55" stroke="#030814" strokeWidth="3.5" strokeLinecap="round" />
            {/* Right Leg */}
            <path d="M23 35 L28 55" stroke="#030814" strokeWidth="3.5" strokeLinecap="round" />
          </g>

          {/* Golden rim light on mountain edge */}
          <path
            d="M520 190 L555 130 L585 185"
            stroke="url(#rimLight)"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="filter drop-shadow-[0_0_6px_rgba(251,191,36,0.8)]"
          />
          <defs>
            <linearGradient id="rimLight" x1="520" y1="190" x2="585" y2="185" gradientUnits="userSpaceOnUse">
              <stop stopColor="#f59e0b" />
              <stop offset="0.5" stopColor="#fef08a" />
              <stop offset="1" stopColor="#f97316" />
            </linearGradient>
          </defs>
        </svg>

        {/* Ambient starry dust specs */}
        <div className="absolute top-4 left-1/4 w-1 h-1 bg-white/60 rounded-full" />
        <div className="absolute top-10 left-1/3 w-1.5 h-1.5 bg-blue-200/50 rounded-full" />
        <div className="absolute top-6 right-1/3 w-1 h-1 bg-amber-200/70 rounded-full" />
      </div>

      {/* Left Content Area */}
      <div className="relative z-10 flex items-center gap-5 max-w-xl">
        {/* Glowing Calendar Icon Box */}
        <div className="shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-blue-600/40 via-cyan-500/20 to-blue-900/60 border border-cyan-400/50 flex items-center justify-center p-3 shadow-[0_0_20px_rgba(6,182,212,0.35)] backdrop-blur-md">
          <CalendarCheck2 className="w-9 h-9 sm:w-11 sm:h-11 text-cyan-300 filter drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-blue-200 text-sm font-semibold tracking-wide">
            <span>Hello, {userName}</span>
            <span className="text-base animate-pulse">👋</span>
          </div>

          <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-white tracking-tight mt-0.5 drop-shadow-md">
            Welcome back to LifeOS!
          </h2>

          <p className="text-xs sm:text-sm text-blue-100/85 mt-1 font-normal drop-shadow">
            Stay focused, plan smart and achieve your goals.
          </p>
        </div>
      </div>

      {/* Right Motivational Quote */}
      <div className="relative z-10 hidden xl:block text-right max-w-[240px]">
        <p className="text-xs sm:text-sm italic font-medium text-blue-50/90 leading-snug drop-shadow-md">
          {quote}
        </p>
      </div>
    </div>
  );
};
