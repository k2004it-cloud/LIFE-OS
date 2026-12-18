import React from 'react';
import { X, Bell, Calendar, Flame, DollarSign, Check } from 'lucide-react';

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  type: 'calendar' | 'habit' | 'finance' | 'task';
  read: boolean;
}

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClearAll: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  onClearAll,
}) => {
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([
    {
      id: 'notif-1',
      title: 'Upcoming Lecture in 30 Mins',
      description: 'Lecture: Communication is scheduled for 08:00 - 10:00.',
      time: '10m ago',
      type: 'calendar',
      read: false,
    },
    {
      id: 'notif-2',
      title: 'Daily Habit Momentum',
      description: 'Drink Water is at 85% today. Keep your 21-day streak alive!',
      time: '1h ago',
      type: 'habit',
      read: false,
    },
    {
      id: 'notif-3',
      title: 'Monthly Savings Milestone',
      description: 'You saved KSh 12,450 this month (+12% growth). Outstanding work!',
      time: '3h ago',
      type: 'finance',
      read: false,
    },
  ]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const markAllRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
    onClearAll();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end p-4 md:p-6 bg-slate-950/40 backdrop-blur-xs" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden mt-14"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Notifications"
      >
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
            <span className="text-[10px] bg-rose-50 text-rose-600 px-2 py-0.5 rounded-full font-bold">
              {notifications.filter((n) => !n.read).length} new
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={markAllRead}
              className="text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
            >
              Mark all read
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={`p-3.5 hover:bg-slate-50 transition-colors flex gap-3 ${
                !item.read ? 'bg-blue-50/40' : ''
              }`}
            >
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 text-blue-600">
                {item.type === 'calendar' && <Calendar className="w-4 h-4" />}
                {item.type === 'habit' && <Flame className="w-4 h-4" />}
                {item.type === 'finance' && <DollarSign className="w-4 h-4" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-800 truncate">{item.title}</p>
                  <span className="text-[10px] text-slate-400 shrink-0">{item.time}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
