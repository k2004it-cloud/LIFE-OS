import React, { useState } from 'react';
import { Search, Bell, Maximize2, Minimize2, ChevronDown, CheckCircle, Sparkles, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  notificationCount: number;
  userName?: string;
  userRole?: string;
  onOpenProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSearch,
  onOpenNotifications,
  notificationCount,
  userName = 'Vitalis',
  userRole = 'Premium User',
  onOpenProfile,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  return (
    <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 py-4 px-2 lg:px-4">
      {/* Title & Slogan */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0f1f45]">
          LifeOS
        </h1>
        <p className="text-xs sm:text-sm font-medium text-slate-500">
          Live Smarter. Achieve More.
        </p>
      </div>

      {/* Center Search Bar */}
      <div className="w-full md:w-auto flex-1 max-w-xl mx-0 md:mx-6">
        <button
          onClick={onOpenSearch}
          className="w-full bg-white/90 hover:bg-white transition-all duration-200 border border-blue-100/80 rounded-full px-4 py-2.5 flex items-center justify-between shadow-sm hover:shadow group cursor-text"
        >
          <div className="flex items-center gap-2.5 text-slate-500 text-xs sm:text-sm font-normal">
            <Search className="w-4 h-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
            <span>Search anything...</span>
          </div>
          <kbd className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
            Ctrl + K
          </kbd>
        </button>
      </div>

      {/* Right User Actions */}
      <div className="flex items-center gap-3 self-end md:self-auto">
        {/* Notifications Bell */}
        <button
          onClick={onOpenNotifications}
          aria-label="View notifications"
          className="relative w-10 h-10 rounded-full bg-white/80 hover:bg-white border border-blue-100/70 shadow-sm flex items-center justify-center text-slate-600 hover:text-blue-600 transition-colors"
        >
          <Bell className="w-4 h-4" />
          {notificationCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm ring-2 ring-white">
              {notificationCount}
            </span>
          )}
        </button>

        {/* Fullscreen Toggle */}
        <button
          onClick={toggleFullscreen}
          aria-label="Toggle Fullscreen"
          className="w-10 h-10 rounded-full bg-white/80 hover:bg-white border border-blue-100/70 shadow-sm flex items-center justify-center text-slate-600 hover:text-blue-600 transition-colors"
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>

        {/* User Profile Pill */}
        <div
          onClick={onOpenProfile}
          className="flex items-center gap-3 pl-1 pr-3 py-1 bg-white/80 hover:bg-white rounded-full border border-blue-100/80 shadow-sm cursor-pointer transition-all duration-200"
        >
          <div className="relative">
            {/* Vitalis User Avatar with smiling portrait */}
            <div className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-blue-500/30 bg-gradient-to-tr from-amber-700 to-amber-900 flex items-center justify-center shadow-inner">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&h=160&q=80"
                alt="Vitalis"
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Fallback avatar container
                  e.currentTarget.style.display = 'none';
                }}
              />
              <span className="text-white text-xs font-bold uppercase select-none">VK</span>
            </div>
            {/* Green Online status dot */}
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white" />
          </div>

          <div className="text-left leading-tight hidden sm:block">
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-slate-800">{userName}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <span className="text-[10px] font-medium text-slate-400 block">{userRole}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
