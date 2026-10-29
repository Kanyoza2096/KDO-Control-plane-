import { useState, useEffect } from 'react';
import { Download, Wifi, WifiOff, RefreshCw, X, ShieldCheck, Smartphone } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useStore } from '../../store/useStore';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PWAController() {
  const { showToast } = useStore();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [swUpdateAvailable, setSwUpdateAvailable] = useState(false);

  useEffect(() => {
    // Online / Offline Handlers
    const handleOnline = () => {
      setIsOnline(true);
      showToast('Network connection restored. Syncing telemetry buffer...');
    };

    const handleOffline = () => {
      setIsOnline(false);
      showToast('Offline Mode: System operating on cached kernel state.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Check if app is running as standalone PWA
    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone) {
      setIsInstalled(true);
    }

    // PWA BeforeInstallPrompt Event Listener
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstallBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Listen for Service Worker Updates
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (!reg) return;
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setSwUpdateAvailable(true);
              }
            });
          }
        });
      });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, [showToast]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    if (choiceResult.outcome === 'accepted') {
      showToast('KDO Control Center installed to home screen.');
      setIsInstalled(true);
      setShowInstallBanner(false);
    } else {
      showToast('PWA installation postponed.');
    }
    setDeferredPrompt(null);
  };

  const handleReloadApp = () => {
    window.location.reload();
  };

  return (
    <>
      {/* Offline Alert Floating Banner */}
      {!isOnline && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-xl bg-amber-950/90 border border-amber-500/50 text-amber-200 px-4 py-2.5 rounded-xl backdrop-blur-md shadow-2xl flex items-center justify-between font-mono text-xs animate-bounce">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            <span><strong>OFFLINE MODE:</strong> Telemetry buffered locally. Local cache active.</span>
          </div>
          <Badge variant="warning" size="sm">CACHED</Badge>
        </div>
      )}

      {/* SW Update Banner */}
      {swUpdateAvailable && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-cyan-950/95 border border-cyan-400/60 text-cyan-100 p-4 rounded-xl shadow-2xl backdrop-blur-md font-mono text-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold uppercase flex items-center gap-2 text-cyan-300">
              <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin" />
              Kernel Core Update Available
            </span>
            <button onClick={() => setSwUpdateAvailable(false)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-slate-300">A new build release is cached and ready for instant deployment.</p>
          <Button size="sm" variant="cyber" className="w-full" onClick={handleReloadApp} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Deploy New Release
          </Button>
        </div>
      )}

      {/* PWA Install Banner */}
      {showInstallBanner && deferredPrompt && !isInstalled && (
        <div className="fixed bottom-6 left-6 z-50 max-w-md bg-slate-900/95 border border-cyan-500/40 text-slate-100 p-4 rounded-2xl shadow-2xl backdrop-blur-md font-mono text-xs space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-cyan-500/20 border border-cyan-500/40 rounded-xl text-cyan-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">Install KDO Control Center</h4>
                <p className="text-slate-400 text-[11px]">Run as a standalone desktop/mobile app with offline support.</p>
              </div>
            </div>
            <button onClick={() => setShowInstallBanner(false)} className="text-slate-500 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button size="sm" variant="cyber" className="w-full" onClick={handleInstallClick} leftIcon={<Download className="w-3.5 h-3.5" />}>
              Install Native PWA
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowInstallBanner(false)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
