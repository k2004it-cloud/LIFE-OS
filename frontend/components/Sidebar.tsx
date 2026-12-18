import React from 'react';
import {
  LayoutDashboard,
  CheckCircle2,
  Calendar,
  Sparkles,
  BarChart3,
  Settings,
  HelpCircle,
  Target,
  BadgeDollarSign,
  Flame,
  ArrowRight,
  BrainCircuit,
} from 'lucide-react';
import { NavItem } from '../types';
import { LifeOSLogo } from './LifeOSLogo';

interface SidebarProps {
  currentTab: NavItem;
  onSelectTab: (tab: NavItem) => void;
  onOpenExploreAI: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  onOpenExploreAI,
}) => {
  const menuItems: { name: NavItem; icon: React.ComponentType<{ className?: string }> }[] = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Tasks', icon: CheckCircle2 },
    { name: 'Calendar', icon: Calendar },
    { name: 'Habits', icon: Flame },
    { name: 'Finance', icon: BadgeDollarSign },
    { name: 'Goals', icon: Target },
    { name: 'AI Assistant', icon: Sparkles },
    { name: 'Reports', icon: BarChart3 },
    { name: 'Settings', icon: Settings },
    { name: 'Help & Support', icon: HelpCircle },
  ];

  return (
    <aside className="w-56 lg:w-60 shrink-0 bg-gradient-to-b from-[#091535] via-[#08122c] to-[#040a1b] text-white flex flex-col justify-between py-6 px-4 select-none min-h-screen border-r border-slate-800/40 shadow-2xl relative z-20">
      <div>
        {/* Brand Logo & Name */}
        <div className="flex flex-col items-center justify-center mb-8 px-2 cursor-pointer" onClick={() => onSelectTab('Dashboard')}>
          <LifeOSLogo size={64} className="mb-2 rounded-2xl shadow-lg shadow-blue-500/30" />
          <h1 className="text-xl font-extrabold tracking-tight text-white">LifeOS</h1>
          <p className="text-[10px] uppercase tracking-[0.25em] text-blue-300/80 font-medium mt-0.5">
            live smarter · achieve more
          </p>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.name;

            return (
              <button
                key={item.name}
                onClick={() => onSelectTab(item.name)}
                className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-200 group text-left ${
                  isActive
                    ? 'bg-gradient-to-r from-[#1772f6] to-[#0e56d4] text-white shadow-lg shadow-blue-600/35 ring-1 ring-blue-400/40'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-cyan-400'
                  }`}
                />
                <span className="truncate">{item.name}</span>
                {isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-300 shadow-[0_0_6px_#00e5ff]" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* LifeOS assistant promotion */}
      <div className="mt-6 pt-4 border-t border-slate-800/60">
        <div className="relative rounded-2xl bg-gradient-to-b from-[#0e1d44]/90 to-[#07112c]/95 border border-cyan-500/20 p-3.5 text-center overflow-hidden group shadow-lg">
          {/* Subtle glowing backdrop */}
          <div className="absolute -top-10 -right-10 w-24 h-24 bg-cyan-500/10 rounded-full blur-xl pointer-events-none group-hover:bg-cyan-500/20 transition-colors" />

          {/* AI Brain Graphic */}
          <div className="flex justify-center mb-2.5">
            <div className="relative w-14 h-14 flex items-center justify-center">
              {/* Outer glowing pulsing orb */}
              <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-md animate-pulse" />
              <div className="relative w-12 h-12 rounded-full bg-gradient-to-br from-blue-900/60 to-cyan-950/80 border border-cyan-400/30 flex items-center justify-center">
                <BrainCircuit className="w-7 h-7 text-cyan-300 filter drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-blue-200/80 font-normal">Powered by</p>
          <p className="text-sm font-bold text-white tracking-wide">LifeOS Assistant</p>
          <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
            Smarter Decisions.<br />A Better You.
          </p>

          <button
            onClick={onOpenExploreAI}
            className="mt-3 w-full py-1.5 px-3 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white rounded-full text-[11px] font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-cyan-500/20 hover:shadow-cyan-500/40 transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <span>Explore More</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </aside>
  );
};
