import React, { useState } from 'react';
import { Download, Share, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { Dictionary } from '../utils/i18n';
import { IconTooltip } from './IconTooltip';

interface PWAInstallButtonProps {
  t: Dictionary;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ t }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <IconTooltip label={t.actions.installApp}>
        <Button
          type="button"
          variant="outline"
          size="default"
          data-testid="pwa-install-btn"
          onClick={() => void install()}
          className="h-8 w-8 shrink-0 gap-1.5 rounded-lg border-primary/25 bg-primary/[0.04] px-0 text-xs font-medium text-primary hover:bg-primary/[0.1] hover:text-primary md:w-auto md:px-2.5"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden md:inline">{t.actions.installApp}</span>
        </Button>
      </IconTooltip>
    );
  }

  if (isIOS) {
    return (
      <>
        <IconTooltip label={t.actions.installApp}>
          <Button
            type="button"
            variant="outline"
            size="default"
            data-testid="pwa-ios-install-btn"
            onClick={() => setShowIOSGuide(true)}
            className="h-8 w-8 shrink-0 gap-1.5 rounded-lg border-primary/25 bg-primary/[0.04] px-0 text-xs font-medium text-primary hover:bg-primary/[0.1] hover:text-primary md:w-auto md:px-2.5"
          >
            <Share className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">{t.actions.installApp}</span>
          </Button>
        </IconTooltip>

        <Dialog open={showIOSGuide} onOpenChange={setShowIOSGuide}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="font-display text-base">
                {t.actions.iosInstallTitle}
              </DialogTitle>
              <DialogDescription>{t.actions.iosInstallDesc}</DialogDescription>
            </DialogHeader>
            <ol className="space-y-2 rounded-lg border border-primary/20 bg-primary/[0.03] p-3.5 text-xs leading-relaxed text-foreground dark:border-primary/25 dark:bg-primary/[0.05]">
              <li>1. {t.actions.iosInstallStep1}</li>
              <li>2. {t.actions.iosInstallStep2}</li>
            </ol>
            <div className="flex justify-end">
              <Button type="button" size="sm" onClick={() => setShowIOSGuide(false)}>
                {t.actions.close}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ t: Dictionary }> = ({ t }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-full border border-primary/30 bg-card/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-lg backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
      <span>{t.actions.offlineBanner}</span>
    </div>
  );
};
