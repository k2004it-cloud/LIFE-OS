import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function InstallPwaButton() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [manualInstall, setManualInstall] = useState<'ios' | 'chromium' | null>(null);

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setManualInstall(null);
    };
    const userAgent = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const safari = /Safari/.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent);
    const chromium = (/Android/.test(userAgent) && /Chrome/.test(userAgent)) || /Chrome|Edg/.test(userAgent);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!standalone && ios && safari) setManualInstall('ios');
    else if (!standalone && chromium && window.isSecureContext && 'serviceWorker' in navigator) setManualInstall('chromium');

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const installApp = async () => {
    if (!installPrompt) return;
    try {
      const prompt = installPrompt;
      setInstallPrompt(null);
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') setManualInstall(null);
    } catch {
      setManualInstall('chromium');
    }
  };

  if (!installPrompt && !manualInstall) return null;
  return (
    <div className="fixed bottom-16 right-4 z-[65] flex flex-col items-end gap-2">
      {installPrompt && <button type="button" onClick={() => void installApp()} className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-xl hover:bg-blue-700"><Download size={16} />Install LifeOS</button>}
      {!installPrompt && manualInstall && <p className="max-w-xs rounded-xl border border-slate-600 bg-slate-950/95 px-4 py-3 text-xs font-medium text-white shadow-xl" role="note">{manualInstall === 'ios' ? 'To install LifeOS: open this page in Safari, tap Share, then Add to Home Screen.' : 'To install LifeOS: open your browser menu and choose Install app or Add to Home screen.'}</p>}
    </div>
  );
}
