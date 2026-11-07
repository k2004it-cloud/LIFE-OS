import React from 'react';
import { X, BrainCircuit, Sparkles, Zap, ShieldCheck, ArrowRight, Check } from 'lucide-react';

interface ExploreAIModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExploreAIModal: React.FC<ExploreAIModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const features = [
    {
      title: 'Adaptive Schedule Optimization',
      desc: 'NextMind AI automatically aligns your energy levels and class schedules with your peak productivity windows.',
      icon: Zap,
    },
    {
      title: 'Predictive Financial Forecasting',
      desc: 'Anticipates upcoming semester expenditures, tracks KSh savings trajectory, and warns before budget slips.',
      icon: Sparkles,
    },
    {
      title: 'Neural Habit Acceleration',
      desc: 'Pinpoints habit drop-off patterns and recommends personalized micro-adjustments for study and fitness.',
      icon: BrainCircuit,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg bg-[#071333] text-white rounded-3xl shadow-2xl border border-cyan-500/30 overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-cyan-500/25">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold tracking-tight">NextMind AI</h3>
              <p className="text-xs text-cyan-300">Smarter Decisions. A Better You.</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 relative z-10">
          <p className="text-xs text-slate-300 leading-relaxed">
            NextMind AI is the intelligence core powering LifeOS. Built with advanced cognitive algorithms, it transforms raw calendar schedules, tasks, and budgets into an effortless path toward your life goals.
          </p>

          <div className="space-y-3 pt-2">
            {features.map((feat, i) => {
              const Icon = feat.icon;
              return (
                <div
                  key={i}
                  className="p-3.5 rounded-2xl bg-white/5 border border-white/10 hover:border-cyan-400/40 transition-colors flex items-start gap-3.5"
                >
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">{feat.title}</h4>
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 flex items-center justify-between">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Private & encrypted
            </span>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <span>Done</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
