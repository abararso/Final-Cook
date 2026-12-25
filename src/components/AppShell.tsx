import React from 'react';
import {
  BarChart3,
  BookOpenCheck,
  CalendarRange,
  ClipboardList,
  Moon,
  Plus,
  Sun,
  Timer,
} from 'lucide-react';
import type { TabId } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onQuickAdd: () => void;
  onShowIOSGuide: () => void;
  timerRunning: boolean;
  timerLabel: string;
  dueMistakesCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'Today', label: 'Today', icon: Timer },
  { id: 'Roadmap', label: 'Roadmap', icon: CalendarRange },
  { id: 'Progress', label: 'Progress', icon: BookOpenCheck },
  { id: 'Log', label: 'Log', icon: ClipboardList },
  { id: 'Review', label: 'Review', icon: BarChart3 },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onTabChange,
  isDark,
  onToggleTheme,
  onQuickAdd,
  onShowIOSGuide,
  timerRunning,
  timerLabel,
  dueMistakesCount,
  children,
}) => {
  return (
    <div className="min-h-dvh bg-[#F6F7FA] text-[#13203B] transition-colors dark:bg-[#0B1120] dark:text-[#EDF0F7]">
      {/* Compact Sticky Top App Bar (52px mobile, <=15% sticky budget with 60px bottom nav) */}
      <header className="sticky top-0 z-30 border-b border-[#E4E7EE] bg-white/88 backdrop-blur-md pt-safe dark:border-[#24304A] dark:bg-[#0F172A]/88">
        <div className="mx-auto flex h-[52px] max-w-6xl items-center justify-between gap-4 px-4 lg:h-14 lg:px-6 lg:pl-[216px]">
          <button
            type="button"
            onClick={() => onTabChange('Today')}
            className="font-display flex items-center gap-2 text-lg font-bold tracking-tight text-[#13203B] whitespace-nowrap shrink-0 dark:text-[#EDF0F7] lg:hidden"
          >
            Exam Run
          </button>

          <div className="hidden items-center gap-3 lg:flex">
            <span className="font-display text-lg font-bold tracking-tight text-[#13203B] dark:text-[#EDF0F7]">
              {activeTab}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {timerRunning && activeTab !== 'Today' && (
              <button
                type="button"
                onClick={() => onTabChange('Today')}
                className="font-mono-num inline-flex min-h-[36px] items-center rounded-lg bg-[#13203B] px-2.5 py-1 text-xs font-semibold text-[#F2A900] whitespace-nowrap shrink-0 dark:bg-[#F2A900] dark:text-[#13203B]"
                aria-label="Return to active focus timer"
              >
                {timerLabel}
              </button>
            )}
            <PWAInstallButton onShowIOSGuide={onShowIOSGuide} variant="header" />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#5C667A] transition-colors hover:bg-[#EFF2F6] hover:text-[#13203B] dark:text-[#93A0B8] dark:hover:bg-[#1A243B] dark:hover:text-[#EDF0F7]"
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Desktop Side Navigation Rail */}
      <aside
        aria-label="Main navigation"
        className="fixed bottom-0 left-0 top-0 z-40 hidden w-[200px] flex-col border-r border-[#E4E7EE] bg-white px-3 py-5 dark:border-[#24304A] dark:bg-[#0F172A] lg:flex"
      >
        <div className="mb-6 flex items-center gap-2.5 px-2.5">
          <img src="/icon.svg" alt="" className="h-8 w-8 rounded-lg" />
          <span className="font-display text-lg font-extrabold tracking-tight text-[#13203B] dark:text-[#EDF0F7]">
            Exam Run
          </span>
        </div>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#13203B] text-white dark:bg-[#F2A900] dark:text-[#13203B]'
                    : 'text-[#5C667A] hover:bg-[#EFF2F6] hover:text-[#13203B] dark:text-[#93A0B8] dark:hover:bg-[#1A243B] dark:hover:text-[#EDF0F7]'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="flex-1 text-left">{label}</span>
                {id === 'Log' && dueMistakesCount > 0 && (
                  <span
                    className={`font-mono-num text-xs font-semibold ${
                      active ? 'text-[#F2A900] dark:text-[#13203B]' : 'text-[#D08500] dark:text-[#F2A900]'
                    }`}
                  >
                    {dueMistakesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onQuickAdd}
          className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#E89B0C] px-4 text-sm font-bold text-[#13203B] transition-colors hover:bg-[#D08500] active:scale-[0.98]"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>Quick Add</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-4 lg:px-6 lg:pb-12 lg:pl-[224px] lg:pt-6">
        <div key={activeTab} className="animate-view-enter">
          {children}
        </div>
      </main>

      {/* Quick-Add Floating Action Button (Mobile thumb zone) */}
      <button
        type="button"
        onClick={onQuickAdd}
        aria-label="Quick add task, mistake, note, or routine"
        className="fixed bottom-[76px] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E89B0C] text-[#13203B] shadow-lg shadow-[#13203B]/20 transition-transform hover:bg-[#D08500] active:scale-95 pb-0 lg:hidden"
      >
        <Plus className="h-6 w-6 stroke-[2.5]" />
      </button>

      {/* Mobile 5-Tab Bottom Navigation Bar (60px height) */}
      <nav
        aria-label="Bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E4E7EE] bg-white/92 backdrop-blur-md pb-safe dark:border-[#24304A] dark:bg-[#0F172A]/92 lg:hidden"
      >
        <div className="grid h-[60px] grid-cols-5 items-stretch">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors active:scale-95 ${
                  active
                    ? 'text-[#13203B] dark:text-[#F2A900]'
                    : 'text-[#5C667A] dark:text-[#93A0B8]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {active && (
                  <span
                    className="absolute top-0 h-[3px] w-8 rounded-b-full bg-[#E89B0C] dark:bg-[#F2A900]"
                    aria-hidden="true"
                  />
                )}
                <div className="relative">
                  <Icon className={`h-[21px] w-[21px] ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
                  {id === 'Log' && dueMistakesCount > 0 && (
                    <span
                      aria-label={`${dueMistakesCount} mistakes due`}
                      className="font-mono-num absolute -right-2.5 -top-1 text-[10px] font-bold text-[#D08500] dark:text-[#F2A900]"
                    >
                      {dueMistakesCount}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] leading-tight whitespace-nowrap ${active ? 'font-bold' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
