import React from 'react';
import { ArrowRight, Crown } from 'lucide-react';

interface PremiumPromoCardProps {
  onGoPremium: () => void;
}

export const PremiumPromoCard: React.FC<PremiumPromoCardProps> = ({
  onGoPremium,
}) => {
  return (
    <div className="relative rounded-2xl overflow-hidden shadow-lg p-5 text-white flex items-center justify-between bg-gradient-to-r from-[#071333] via-[#0c2058] to-[#05112e] border border-blue-500/20 group select-none h-full">
      {/* Background glowing ribbons & lighting */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -right-8 -bottom-10 w-44 h-44 bg-blue-500/20 rounded-full blur-2xl group-hover:bg-cyan-500/25 transition-colors duration-500" />
        {/* Neon blue wavy lines */}
        <svg
          className="absolute right-0 bottom-0 w-48 h-full opacity-60 pointer-events-none"
          viewBox="0 0 200 120"
          fill="none"
        >
          <path
            d="M 20 120 C 60 70, 110 90, 150 40 C 180 0, 200 20, 220 10"
            stroke="url(#neonRibbon)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M 50 120 C 80 80, 130 110, 170 60 C 190 30, 210 40, 230 20"
            stroke="url(#neonRibbon2)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <defs>
            <linearGradient id="neonRibbon" x1="0" y1="120" x2="200" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#00d8ff" />
              <stop offset="1" stopColor="#3b82f6" />
            </linearGradient>
            <linearGradient id="neonRibbon2" x1="0" y1="120" x2="200" y2="0" gradientUnits="userSpaceOnUse">
              <stop stopColor="#60a5fa" />
              <stop offset="1" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-[65%]">
        <h3 className="text-base sm:text-lg font-bold text-white tracking-tight drop-shadow-sm">
          Upgrade to LifeOS Premium
        </h3>
        <p className="text-[11px] text-blue-200/80 mt-1 leading-snug">
          Unlock more features: advanced AI, deeper insights and more!
        </p>

        <button
          onClick={onGoPremium}
          className="mt-3.5 px-4 py-2 rounded-full bg-[#1872f6] hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-600/40 hover:shadow-blue-500/60 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
        >
          <span>Go Premium</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Glowing Neon Crown Icon Illustration */}
      <div className="relative z-10 shrink-0 w-20 h-20 flex items-center justify-center">
        {/* Glow halo */}
        <div className="absolute inset-0 bg-cyan-400/20 rounded-full blur-md animate-pulse" />

        {/* Futuristic Glowing Crown SVG */}
        <svg
          className="w-16 h-16 drop-shadow-[0_0_12px_rgba(0,216,255,0.85)] filter"
          viewBox="0 0 64 64"
          fill="none"
        >
          {/* Crown outline */}
          <path
            d="M 10 44 L 14 22 L 24 34 L 32 16 L 40 34 L 50 22 L 54 44 Z"
            fill="url(#crownGradient)"
            stroke="#00e5ff"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Jewels / Peaks */}
          <circle cx="14" cy="21" r="2.5" fill="#ffffff" />
          <circle cx="32" cy="15" r="3" fill="#ffffff" />
          <circle cx="50" cy="21" r="2.5" fill="#ffffff" />

          {/* Base band */}
          <path
            d="M 10 46 C 24 49, 40 49, 54 46"
            stroke="#00e5ff"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          <defs>
            <linearGradient id="crownGradient" x1="32" y1="16" x2="32" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#00f2fe" stopOpacity="0.4" />
              <stop offset="1" stopColor="#0072ff" stopOpacity="0.1" />
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
};
