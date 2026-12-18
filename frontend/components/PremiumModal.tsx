import React from 'react';
import { X, Crown, Check, Sparkles, ArrowRight } from 'lucide-react';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
  onLogout?: () => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({ isOpen, onClose, userName, onLogout }) => {
  if (!isOpen) return null;

  const benefits = [
    'Unlimited NextMind AI Life Assistant queries & daily morning plans',
    'Deep financial forecasting, automatic savings goals & expense tracking',
    'Smart calendar collision detection & autonomous time-blocking',
    'Extended habit analytics, trend forecasting & streak preservation',
    'Custom goal roadmaps with milestones & degree exam study schedules',
    'High-priority cloud synchronization & encrypted backups',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-gradient-to-b from-[#09173d] via-[#071333] to-[#040c21] text-white rounded-3xl shadow-2xl border border-blue-400/30 overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glowing aura */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="p-6 border-b border-slate-800 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/25">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight">LifeOS Premium</h3>
              <p className="text-xs text-amber-300">Unlock your ultimate potential</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 relative z-10">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-400">Current Plan</span>
              <h4 className="text-base font-bold text-white">{userName ?? 'Your'} - Active Premium Tier</h4>
            </div>
            <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 rounded-full text-xs font-bold">
              Active Member
            </span>
          </div>

          <div className="space-y-2.5 pt-1">
            <p className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Included Premium Privileges
            </p>
            {benefits.map((b, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs text-slate-200">
                <div className="w-4 h-4 rounded-full bg-blue-500/30 text-blue-300 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3 h-3 stroke-[3]" />
                </div>
                <span>{b}</span>
              </div>
            ))}
          </div>

          <div className="pt-4 flex items-center justify-end gap-3">
            {onLogout && (
              <button
                onClick={onLogout}
                className="px-5 py-2.5 rounded-full border border-slate-600 text-slate-200 text-xs font-bold hover:bg-white/10 transition-all"
              >
                Sign out
              </button>
            )}
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-full bg-[#1872f6] hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-500/30 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span>Continue Enjoying Premium</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
