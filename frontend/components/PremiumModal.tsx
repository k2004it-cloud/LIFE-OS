import React from 'react';
import { ArrowRight, LogOut, UserRound, X } from 'lucide-react';

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
  onLogout?: () => void;
}

export const PremiumModal: React.FC<PremiumModalProps> = ({ isOpen, onClose, userName, onLogout }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm" role="presentation">
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-blue-400/30 bg-gradient-to-b from-[#09173d] via-[#071333] to-[#040c21] text-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
      >
        <div className="flex items-center justify-between border-b border-slate-800 p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-500/20 text-blue-200">
              <UserRound size={21} />
            </span>
            <div>
              <h2 id="account-title" className="text-lg font-bold">Account</h2>
              <p className="text-sm text-slate-300">Your LifeOS workspace</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close account" className="rounded-full p-2 text-slate-300 hover:bg-white/10 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <span className="text-sm font-medium text-slate-300">Signed in as</span>
            <p className="mt-1 text-base font-semibold text-white">{userName || 'LifeOS user'}</p>
          </div>
          <p className="text-sm leading-6 text-slate-300">
            Premium subscriptions and billing are not available in this version of LifeOS.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            {onLogout && (
              <button type="button" onClick={onLogout} className="inline-flex items-center gap-2 rounded-full border border-slate-600 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10">
                <LogOut size={15} /> Sign out
              </button>
            )}
            <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
              Close <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
