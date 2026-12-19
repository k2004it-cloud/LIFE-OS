import React from 'react';
import { Bell, Calendar, Check, DollarSign, Flame, ListChecks, Target, X } from 'lucide-react';
import type { LifeNotification } from '../types';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: LifeNotification[];
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

function CategoryIcon({ category }: { category: LifeNotification['category'] }) {
  const Icon = category === 'calendar' ? Calendar
    : category === 'habits' ? Flame
      : category === 'finance' ? DollarSign
        : category === 'goals' ? Target
          : category === 'tasks' ? ListChecks : Bell;
  return <Icon className="h-4 w-4" />;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({ isOpen, onClose, notifications, onMarkAllRead, onClearAll }) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const unread = notifications.filter((item) => !item.readAt).length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end p-4 md:p-6 bg-slate-950/40 backdrop-blur-xs" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden mt-14" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Notifications">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2"><Bell className="w-4 h-4 text-blue-600" /><h3 className="text-sm font-bold text-slate-900">Notifications</h3><span className="text-[10px] bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full font-bold">{unread} new</span></div>
          <div className="flex items-center gap-3">
            {unread > 0 && <button type="button" onClick={onMarkAllRead} className="text-xs text-blue-600 hover:text-blue-700 font-semibold">Mark all read</button>}
            {notifications.length > 0 && <button type="button" onClick={onClearAll} className="text-xs text-slate-500 hover:text-rose-600 font-semibold">Clear</button>}
            <button type="button" aria-label="Close notifications" onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
          </div>
        </div>
        <div className="divide-y divide-slate-100 max-h-[min(70vh,560px)] overflow-y-auto">
          {notifications.length ? notifications.map((item) => (
            <article key={item.id} className={`p-3.5 flex gap-3 ${!item.readAt ? 'bg-blue-50/40' : ''}`}>
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 text-blue-600"><CategoryIcon category={item.category} /></div>
              <div className="flex-1 min-w-0"><div className="flex items-start justify-between gap-2"><p className="text-xs font-bold text-slate-800">{item.title}</p>{item.readAt && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-label="Read" />}</div><p className="text-[11px] text-slate-600 mt-1 leading-snug">{item.description}</p><time className="mt-1 block text-[10px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</time></div>
            </article>
          )) : <p className="p-6 text-center text-xs text-slate-500">No notifications yet. Enable an automation in Settings to get reminders.</p>}
        </div>
      </div>
    </div>
  );
};
