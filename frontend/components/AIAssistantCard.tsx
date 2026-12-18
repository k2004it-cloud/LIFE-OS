import React, { useState } from 'react';
import { Sparkles, Send, CheckCircle2, MessageSquareText, RefreshCw } from 'lucide-react';

interface AIAssistantCardProps {
  userName?: string;
  onActionClick?: (action: string) => void;
}

export const AIAssistantCard: React.FC<AIAssistantCardProps> = ({
  userName = 'Vitalis',
  onActionClick,
}) => {
  const [inputText, setInputText] = useState('');
  const [activeSpeech, setActiveSpeech] = useState<{
    greeting: string;
    message: string;
  }>({
    greeting: `“Hi ${userName}!”`,
    message: 'What would you like to accomplish today?',
  });
  const [isTyping, setIsTyping] = useState(false);

  const quickActions = [
    'Plan my day',
    'Set a goal',
    'Track spending',
    'Give advice',
  ];

  const handleAction = (action: string) => {
    setIsTyping(true);
    setActiveSpeech({
      greeting: `“Great choice!”`,
      message: `Analyzing your schedule and priorities for "${action}"...`,
    });

    setTimeout(() => {
      setIsTyping(false);
      if (action === 'Plan my day') {
        setActiveSpeech({
          greeting: `“Here is your game plan:”`,
          message: `You have 4 events today starting with Lecture: Communication at 08:00, and 3 priority tasks. Let's conquer the day!`,
        });
      } else if (action === 'Set a goal') {
        setActiveSpeech({
          greeting: `“Goal Assistant Active!”`,
          message: `Your degree progress is at 75% and savings at 60%. What new milestone would you like to set?`,
        });
      } else if (action === 'Track spending') {
        setActiveSpeech({
          greeting: `“Financial Health Check:”`,
          message: `Current balance is KSh 12,450 (+12% growth). Income was KSh 28,000 against KSh 15,550 in expenses. You're on track!`,
        });
      } else if (action === 'Give advice') {
        setActiveSpeech({
          greeting: `“Daily Wisdom:”`,
          message: `“Small disciplines repeated with consistency every day lead to great achievements gained slowly over time.” Keep going!`,
        });
      }
    }, 600);

    if (onActionClick) {
      onActionClick(action);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const query = inputText;
    setInputText('');
    setIsTyping(true);
    setActiveSpeech({
      greeting: `“Thinking...”`,
      message: `Processing: "${query}"`,
    });

    setTimeout(() => {
      setIsTyping(false);
      setActiveSpeech({
        greeting: `“NextMind AI:”`,
        message: `I've noted that! You're making solid progress on your daily habits (85% water, 92% exercise). Anything else you need help with?`,
      });
    }, 800);
  };

  return (
    <div className="bg-white rounded-2xl p-4 lg:p-5 shadow-sm border border-blue-50/80 flex flex-col justify-between h-full select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-800 tracking-tight">
            AI Life Assistant
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-600 border border-emerald-200/50">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Online
        </span>
      </div>

      {/* Middle: Robot Character + Speech Bubble */}
      <div className="flex items-center gap-3 my-2">
        {/* 3D Cute Robot Assistant SVG */}
        <div className="relative shrink-0 w-24 h-28 flex items-center justify-center">
          <svg className="w-full h-full drop-shadow-md" viewBox="0 0 120 140" fill="none">
            {/* Robot Head Outer */}
            <rect x="25" y="15" width="70" height="55" rx="20" fill="url(#botBodyGradient)" stroke="#cbd5e1" strokeWidth="2" />
            {/* Robot Head Ears/Antennas */}
            <circle cx="20" cy="42" r="6" fill="#94a3b8" />
            <circle cx="20" cy="42" r="3" fill="#38bdf8" />
            <circle cx="100" cy="42" r="6" fill="#94a3b8" />
            <circle cx="100" cy="42" r="3" fill="#38bdf8" />

            {/* Top Antenna */}
            <path d="M60 15 L60 6" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
            <circle cx="60" cy="5" r="4" fill="#00d8ff" className="animate-pulse" />

            {/* Visor Screen (Dark Navy) */}
            <rect x="33" y="24" width="54" height="36" rx="14" fill="#0b1736" stroke="#1e293b" strokeWidth="1.5" />

            {/* Visor Glow Eyes (Cute Curved Smiling Eyes) */}
            <path
              d="M44 42 Q49 34 54 42"
              stroke="#00f2fe"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
              className="filter drop-shadow-[0_0_6px_#00f2fe]"
            />
            <path
              d="M66 42 Q71 34 76 42"
              stroke="#00f2fe"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
              className="filter drop-shadow-[0_0_6px_#00f2fe]"
            />

            {/* Cute blush cheeks */}
            <circle cx="39" cy="48" r="2.5" fill="#38bdf8" opacity="0.6" />
            <circle cx="81" cy="48" r="2.5" fill="#38bdf8" opacity="0.6" />

            {/* Robot Neck */}
            <rect x="52" y="70" width="16" height="6" rx="2" fill="#94a3b8" />

            {/* Robot Body */}
            <rect x="30" y="76" width="60" height="42" rx="16" fill="url(#botBodyGradient)" stroke="#cbd5e1" strokeWidth="2" />

            {/* Chest Core / Badge */}
            <circle cx="60" cy="94" r="8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
            <circle cx="60" cy="94" r="5" fill="#0284c7" className="animate-pulse" />

            {/* Left Arm (Relaxed) */}
            <path d="M30 84 Q18 95 24 110" stroke="#cbd5e1" strokeWidth="8" strokeLinecap="round" fill="none" />
            <circle cx="24" cy="110" r="5" fill="#94a3b8" />

            {/* Right Arm giving Thumbs-Up */}
            <path d="M90 84 Q104 92 98 104" stroke="#cbd5e1" strokeWidth="8" strokeLinecap="round" fill="none" />
            {/* Hand with Thumbs Up */}
            <g transform="translate(94, 98)">
              {/* Palm */}
              <circle cx="6" cy="6" r="6" fill="#94a3b8" />
              {/* Thumb pointing up */}
              <rect x="5" y="-5" width="4.5" height="10" rx="2.25" fill="#64748b" />
            </g>

            <defs>
              <linearGradient id="botBodyGradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="60%" stopColor="#f1f5f9" />
                <stop offset="100%" stopColor="#e2e8f0" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Speech Bubble */}
        <div className="relative flex-1 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 shadow-xs">
          {/* Arrow pointing left */}
          <div className="absolute top-6 -left-2 w-0 h-0 border-t-[7px] border-t-transparent border-r-[8px] border-r-slate-200/80 border-b-[7px] border-b-transparent" />
          <div className="absolute top-6 -left-1.5 w-0 h-0 border-t-[6px] border-t-transparent border-r-[7px] border-r-slate-50 border-b-[6px] border-b-transparent" />

          <p className="text-xs font-bold text-slate-800 tracking-tight">
            {activeSpeech.greeting}
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
            {activeSpeech.message}
          </p>
        </div>
      </div>

      {/* Quick Action Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 my-2.5">
        {quickActions.map((action) => (
          <button
            key={action}
            onClick={() => handleAction(action)}
            className="py-1 px-2 text-center rounded-full bg-slate-50 hover:bg-blue-50/80 border border-slate-200/80 hover:border-blue-300 text-slate-700 hover:text-blue-700 text-[11px] font-medium transition-all duration-150 truncate cursor-pointer shadow-2xs"
          >
            {action}
          </button>
        ))}
      </div>

      {/* Bottom Input Field */}
      <form onSubmit={handleSend} className="relative mt-1">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask me anything..."
          className="w-full bg-slate-50/90 focus:bg-white text-slate-800 text-xs rounded-full pl-4 pr-11 py-2.5 border border-slate-200 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all placeholder:text-slate-400"
        />
        <button
          type="submit"
          disabled={!inputText.trim() && !isTyping}
          aria-label="Send message to AI"
          className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#1872f6] hover:bg-blue-600 disabled:opacity-50 text-white flex items-center justify-center shadow-md shadow-blue-500/30 transition-all cursor-pointer"
        >
          {isTyping ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5 -rotate-12 translate-x-px" />
          )}
        </button>
      </form>
    </div>
  );
};
