import React from 'react';
import { ArrowRight, CheckCircle2, Repeat, Timer } from 'lucide-react';
import { formatNiceDate } from '../utils/dates';

interface WelcomeOverlayProps {
  examDate: string;
  onStart: () => void;
}

export const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({ examDate, onStart }) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-gradient-to-br from-[#13203B] via-[#192C52] to-[#213B70] px-6 py-10 text-white animate-fade-in">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-[22px] bg-white/10 ring-1 ring-white/20">
          <img src="/icon.svg" alt="Exam Run logo" className="h-14 w-14 rounded-xl" />
        </div>

        <h1 className="font-display text-4xl font-extrabold tracking-tight text-white">
          Exam Run
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-base leading-relaxed text-white/80">
          One focused subject a day until finals on {formatNiceDate(examDate)}. Built to stay offline on your phone.
        </p>

        <div className="mt-8 grid grid-cols-3 gap-3 text-left">
          <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/10">
            <Timer className="h-5 w-5 text-[#F2A900]" />
            <p className="mt-2.5 text-sm font-semibold text-white">Focus clock</p>
            <p className="mt-0.5 text-xs text-white/70">Persistent alerts</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/10">
            <Repeat className="h-5 w-5 text-[#F2A900]" />
            <p className="mt-2.5 text-sm font-semibold text-white">Mistake loop</p>
            <p className="mt-0.5 text-xs text-white/70">1 · 3 · 7 day redo</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/10">
            <CheckCircle2 className="h-5 w-5 text-[#F2A900]" />
            <p className="mt-2.5 text-sm font-semibold text-white">Smart plan</p>
            <p className="mt-0.5 text-xs text-white/70">Auto reschedule</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onStart}
          className="mt-9 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#F2A900] px-6 text-base font-bold text-[#13203B] shadow-lg transition-transform hover:bg-[#F6B926] active:scale-[0.98]"
        >
          <span>Start today</span>
          <ArrowRight className="h-5 w-5" />
        </button>

        <p className="mt-4 text-xs text-white/60">
          Saved locally on this device · Export JSON backups anytime
        </p>
      </div>
    </div>
  );
};
