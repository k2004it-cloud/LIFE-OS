import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function InstallPwaButton() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installError, setInstallError] = useState('');

  useEffect(() => {
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setInstallPrompt(null);
      setInstallError('');
    };

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const installApp = async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    setInstallPrompt(null);
    setInstallError('');
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch {
      setInstallError('Installation could not start. Use your browser menu to install LifeOS.');
    }
  };

  if (!installPrompt && !installError) return null;

  return (
    <div className="fixed bottom-16 right-4 z-[65] flex flex-col items-end gap-2">
      {installError && <p role="alert" className="max-w-xs rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 shadow">{installError}</p>}
      {installPrompt && (
        <button type="button" onClick={() => void installApp()} className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-xl hover:bg-blue-700">
          <Download size={16} />
          Install LifeOS
        </button>
      )}
    </div>
  );
}
