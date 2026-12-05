import React, { useState } from 'react';
import { ChevronRight, Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{
  variant?: 'header' | 'card';
  onInstalled?: () => void;
}> = ({ variant = 'header', onInstalled }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, promptInstall } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) return null;
  if (variant === 'header' && !isInstallable && !isIOS && !isAndroid) return null;

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        onInstalled?.();
      }
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          title="Install Android / mobile app"
          aria-label="Install Android / mobile app"
          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-2xl text-xs font-semibold cursor-pointer transition-opacity hover:opacity-85"
          style={{
            backgroundColor: 'var(--femi-primary-soft)',
            color: 'var(--femi-primary)',
          }}
        >
          <Download size={14} />
          <span>Install</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="femi-card w-full p-4 flex items-center gap-3 text-left cursor-pointer"
        >
          <Smartphone size={20} style={{ color: 'var(--femi-primary)' }} />
          <div className="flex-1">
            <div className="text-sm font-semibold">Install Android / mobile app</div>
            <div className="text-xs" style={{ color: 'var(--femi-muted)' }}>
              {isInstallable
                ? 'Install FEMITIENO to your phone home screen and app drawer'
                : 'Add FEMITIENO to your Android home screen for offline use'}
            </div>
          </div>
          <ChevronRight size={18} />
        </button>
      )}

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full max-w-[460px] rounded-t-3xl sm:rounded-3xl p-5 shadow-xl space-y-4"
            style={{
              backgroundColor: 'var(--femi-card)',
              color: 'var(--femi-on-surface)',
              paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone size={20} style={{ color: 'var(--femi-primary)' }} />
                <h3 className="text-lg font-bold">Install FEMITIENO App</h3>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close"
                className="p-2 rounded-full hover:opacity-75 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-3 text-sm">
                <p style={{ color: 'var(--femi-muted)' }}>
                  To install FEMITIENO as a mobile app on iPhone or iPad:
                </p>
                <div className="femi-card p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <Share size={18} style={{ color: 'var(--femi-primary)' }} />
                    <span>1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <PlusSquare size={18} style={{ color: 'var(--femi-primary)' }} />
                    <span>2. Scroll down and tap <strong>Add to Home Screen</strong>.</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <p style={{ color: 'var(--femi-muted)' }}>
                  Install FEMITIENO as a standalone Android app with an icon in your app drawer and full offline support:
                </p>
                <div className="femi-card p-3.5 space-y-2 text-xs leading-relaxed">
                  <p>
                    <strong>Android (Chrome / Edge / Samsung Internet):</strong> Open the app URL directly in Chrome (not inside an in-app browser), tap the menu (<strong>⋮</strong>), and choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </p>
                  <p>
                    <strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong> then <strong>Add to Home Screen</strong>.
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="femi-btn-primary w-full text-sm font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
