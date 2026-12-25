import React from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onShowIOSGuide: () => void;
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onShowIOSGuide,
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (isInstalled) return null;

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={install}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#E89B0C] px-4 py-2.5 text-sm font-semibold text-[#13203B] transition-colors hover:bg-[#D08500] active:scale-[0.98]"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">Install Exam Run</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        aria-label="Install app"
        className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#E89B0C] px-3 py-1.5 text-xs font-semibold text-[#13203B] transition-colors hover:bg-[#D08500] active:scale-[0.97] whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={onShowIOSGuide}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#E4E7EE] bg-white px-4 py-2.5 text-sm font-semibold text-[#13203B] transition-colors hover:bg-[#EFF2F6] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">Add to Home Screen</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={onShowIOSGuide}
        aria-label="Add to Home Screen instructions"
        className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[#E4E7EE] px-2.5 py-1.5 text-xs font-medium text-[#13203B] transition-colors hover:bg-[#EFF2F6] dark:border-[#24304A] dark:text-[#EDF0F7] dark:hover:bg-[#1A243B] whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Install</span>
      </button>
    );
  }

  return null;
};
