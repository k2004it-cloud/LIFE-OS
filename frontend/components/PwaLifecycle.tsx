import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';

export function PwaLifecycle() {
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [updateServiceWorker, setUpdateServiceWorker] = useState<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    const update = registerSW({
      immediate: true,
      onNeedRefresh: () => setNeedsRefresh(true),
      onOfflineReady: () => setOfflineReady(true),
    });
    setUpdateServiceWorker(() => update);
  }, []);

  if (!needsRefresh && !offlineReady) return null;
  return (
    <div className="pwa-lifecycle-banner" role="status" aria-live="polite">
      {needsRefresh ? <><span>A LifeOS update is ready. Your saved workspace will stay on this device.</span><button type="button" disabled={updating || !updateServiceWorker} onClick={() => {
        setUpdating(true);
        void updateServiceWorker?.(true).catch(() => setUpdating(false));
      }}><RefreshCw size={14} />{updating ? 'Updating…' : 'Update now'}</button></> : <><span>LifeOS is ready to open offline. Previously saved data is available after you sign in.</span><button type="button" onClick={() => setOfflineReady(false)} aria-label="Dismiss offline ready message">Dismiss</button></>}
    </div>
  );
}
