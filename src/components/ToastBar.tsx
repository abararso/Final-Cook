import React from 'react';
import { X } from 'lucide-react';
import type { ToastNotice } from '../types';

interface ToastBarProps {
  toast: ToastNotice | null;
  onDismiss: () => void;
}

export const ToastBar: React.FC<ToastBarProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[76px] left-3 right-3 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl bg-[#13203B] px-4 py-3 text-sm text-white shadow-xl animate-view-enter dark:bg-[#1E2B47] lg:bottom-6 lg:left-auto lg:right-24"
    >
      <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
      <div className="flex shrink-0 items-center gap-1">
        {toast.onUndo && (
          <button
            type="button"
            onClick={() => {
              toast.onUndo?.();
              onDismiss();
            }}
            className="min-h-[36px] rounded-lg px-3 py-1 text-xs font-bold text-[#F2A900] transition-colors hover:bg-white/10 whitespace-nowrap"
          >
            {toast.undoLabel ?? 'Undo'}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
