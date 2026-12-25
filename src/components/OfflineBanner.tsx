import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[76px] left-4 right-4 z-40 mx-auto flex max-w-sm items-center justify-center gap-2 rounded-xl border border-[#E89B0C]/40 bg-[#13203B] px-3.5 py-2 text-xs font-medium text-white shadow-lg lg:bottom-5 lg:left-auto lg:right-5"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#F2A900]" />
      <span>Offline mode — saved on this device</span>
    </div>
  );
};
