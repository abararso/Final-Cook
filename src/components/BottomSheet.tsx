import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] animate-fade-in md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[88dvh] w-full flex-col rounded-t-[28px] bg-white text-[#13203B] shadow-2xl animate-sheet-up dark:bg-[#131B2E] dark:text-[#EDF0F7] md:max-w-lg md:rounded-3xl md:border md:border-[#24304A]/20 dark:md:border-[#24304A]">
        {/* Drag handle affordance (mobile) */}
        <div className="flex justify-center pt-2.5 md:hidden" aria-hidden="true">
          <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E7EE] px-5 py-3.5 dark:border-[#24304A]">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#5C667A] dark:text-[#93A0B8]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#5C667A] transition-colors hover:bg-[#EFF2F6] hover:text-[#13203B] dark:text-[#93A0B8] dark:hover:bg-[#1A243B] dark:hover:text-[#EDF0F7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {/* Optional sticky footer */}
        {footer && (
          <div className="border-t border-[#E4E7EE] bg-white px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] dark:border-[#24304A] dark:bg-[#131B2E] md:rounded-b-3xl md:pb-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
