import React, { useEffect, useRef, useState } from 'react';
import { X, Send } from 'lucide-react';
import { aiChat } from '../api';
import { LifeOSLogo } from './LifeOSLogo';

interface ExploreAIModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  isEnabled: boolean;
}

export const ExploreAIModal: React.FC<ExploreAIModalProps> = ({ isOpen, onClose, token, isEnabled }) => {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Array<{ role: 'assistant' | 'user'; text: string }>>([
    { role: 'assistant', text: 'I can review your task plan, habits, or finances. What would you like help with?' },
  ]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isEnabled) return;
    const text = message.trim();
    if (!text || busy) return;
    setMessage('');
    setMessages((current) => [...current, { role: 'user', text }]);
    setBusy(true);
    try {
      const response = await aiChat(token, text);
      setMessages((current) => [...current, { role: 'assistant', text: response.answer }]);
    } catch (error) {
      setMessages((current) => [...current, {
        role: 'assistant',
        text: error instanceof Error ? error.message : 'I could not process that request.',
      }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        className="w-full max-w-lg bg-[#071333] text-white rounded-3xl shadow-2xl border border-cyan-500/30 overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="assistant-title"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="p-6 border-b border-slate-800 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <LifeOSLogo size={40} className="rounded-xl shadow-lg shadow-cyan-500/25" />
            <div>
              <h3 id="assistant-title" className="text-lg font-extrabold tracking-tight">LifeOS Assistant</h3>
              <p className="text-xs text-cyan-300">Smarter Decisions. A Better You.</p>
            </div>
          </div>

          <button
            aria-label="Close AI assistant"
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 relative z-10">
          {!isEnabled ? (
            <div className="rounded-2xl border border-slate-700 bg-slate-900/70 p-5 text-sm leading-relaxed text-slate-200">The AI assistant is turned off in your LifeOS settings. Turn it on there if you want to use it.</div>
          ) : <>
          <div className="h-72 overflow-y-auto space-y-3" aria-live="polite">
            {messages.map((chat, index) => (
              <div key={index} className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${chat.role === 'user' ? 'bg-cyan-500 text-slate-950' : 'bg-white/10 text-slate-100'}`}>{chat.text}</div>
              </div>
            ))}
            {busy && <div className="text-xs text-cyan-300">Thinking...</div>}
          </div>
          <form onSubmit={send} className="mt-4 flex gap-2">
            <input ref={inputRef} value={message} maxLength={2000} onChange={(event) => setMessage(event.target.value)} placeholder="Ask for a task plan, habit tip, or budget review..." className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none" />
            <button type="submit" disabled={!message.trim() || busy} aria-label="Send message" className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500 text-slate-950 disabled:opacity-50"><Send size={16} /></button>
          </form>
          <p className="mt-2 text-[10px] leading-4 text-slate-400">
            Powered by Google Gemini. Relevant LifeOS data may be sent to Google to answer; avoid sharing highly sensitive details.
          </p>
          </>}
        </div>
      </div>
    </div>
  );
};
