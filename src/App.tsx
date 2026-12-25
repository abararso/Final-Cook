import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { LogView } from './components/LogView';
import { OfflineBanner } from './components/OfflineBanner';
import { ProgressView } from './components/ProgressView';
import { ReviewView } from './components/ReviewView';
import { RoadmapView } from './components/RoadmapView';
import { SheetManager } from './components/SheetManager';
import { ToastBar } from './components/ToastBar';
import { TodayView } from './components/TodayView';
import { WelcomeOverlay } from './components/WelcomeOverlay';
import { useExamStore } from './store/useExamStore';
import type { ActiveSheet, TabId } from './types';
import { formatClock, todayISO } from './utils/dates';

export default function App() {
  const store = useExamStore();
  const { state, remainingMs } = store;

  const [activeTab, setActiveTab] = useState<TabId>('Today');
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = todayISO();
    const firstTaskDate = state.tasks.map((t) => t.date).sort()[0];
    return firstTaskDate && today < firstTaskDate ? firstTaskDate : today;
  });
  const [sheet, setSheet] = useState<ActiveSheet>({ type: 'none' });
  const [showWelcome, setShowWelcome] = useState<boolean>(!state.settings.hasSeenWelcome);

  // Sync dark theme readout for icon toggle
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  useEffect(() => {
    const check = () => setIsDark(document.documentElement.classList.contains('dark'));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const handleToggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    store.updateSettings({ theme: next });
  };

  const handleStartFromWelcome = () => {
    setShowWelcome(false);
    store.updateSettings({ hasSeenWelcome: true });
  };

  const handleJumpToDate = (date: string) => {
    setSelectedDate(date);
    setActiveTab('Today');
  };

  const today = todayISO();
  const dueMistakesCount = state.mistakes.filter((m) => m.dueDate && m.dueDate <= today).length;

  return (
    <>
      {showWelcome && (
        <WelcomeOverlay
          examDate={state.settings.examDate}
          onStart={handleStartFromWelcome}
        />
      )}

      <AppShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        onQuickAdd={() =>
          setSheet({
            type: 'quick-add',
            initialKind:
              activeTab === 'Log' ? 'mistake' : activeTab === 'Roadmap' ? 'task' : 'task',
            defaultDate: selectedDate,
          })
        }
        onShowIOSGuide={() => setSheet({ type: 'ios-install' })}
        timerRunning={state.timer.running}
        timerLabel={formatClock(remainingMs)}
        dueMistakesCount={dueMistakesCount}
      >
        {activeTab === 'Today' && (
          <TodayView
            store={store}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onOpenSheet={setSheet}
          />
        )}
        {activeTab === 'Roadmap' && (
          <RoadmapView
            store={store}
            onJumpToDate={handleJumpToDate}
            onOpenSheet={setSheet}
          />
        )}
        {activeTab === 'Progress' && (
          <ProgressView store={store} onOpenSheet={setSheet} />
        )}
        {activeTab === 'Log' && (
          <LogView store={store} onOpenSheet={setSheet} />
        )}
        {activeTab === 'Review' && (
          <ReviewView
            store={store}
            onOpenSheet={setSheet}
            onShowWelcome={() => setShowWelcome(true)}
          />
        )}
      </AppShell>

      <SheetManager
        sheet={sheet}
        onClose={() => setSheet({ type: 'none' })}
        store={store}
        selectedDate={selectedDate}
      />

      <ToastBar toast={store.toast} onDismiss={store.dismissToast} />
      <OfflineBanner />
    </>
  );
}
