import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  Copy,
  CornerDownRight,
  Download,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Vibrate,
  Volume2,
  SunMedium,
} from 'lucide-react';
import type { ExamStore } from '../store/useExamStore';
import type { ActiveSheet } from '../types';
import { requestNotificationPermission } from '../utils/alerts';
import { downloadBackupFile, parseAndValidateBackup } from '../utils/backup';
import {
  addDays,
  formatHours,
  formatMinutes,
  formatNiceDate,
  formatRelativeDate,
  getWeekStartISO,
  isSunday,
  todayISO,
} from '../utils/dates';
import { ProgressRing } from './ProgressRing';
import { PWAInstallButton } from './PWAInstallButton';

interface ReviewViewProps {
  store: ExamStore;
  onOpenSheet: (sheet: ActiveSheet) => void;
  onShowWelcome: () => void;
}

export const ReviewView: React.FC<ReviewViewProps> = ({
  store,
  onOpenSheet,
  onShowWelcome,
}) => {
  const { state, getSubjectColor, getSubjectName } = store;
  const today = todayISO();
  const weekStart = getWeekStartISO(today);
  const [selectedWeek, setSelectedWeek] = useState(weekStart);
  const [reviewDraft, setReviewDraft] = useState<string>(state.reviews[weekStart] ?? '');
  const [pasteText, setPasteText] = useState('');
  const [armedReset, setArmedReset] = useState<'chapters' | 'all' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sevenDaysAgo = addDays(today, -6);

  // Accurate actual-minute calculation over last 7 days
  const recentSessions = useMemo(
    () => state.sessions.filter((s) => s.date >= sevenDaysAgo && s.date <= today),
    [state.sessions, sevenDaysAgo, today]
  );
  const loggedMinutes = recentSessions.reduce((sum, s) => sum + s.minutes, 0);
  const loggedHours = loggedMinutes / 60;

  const plannedHours = useMemo(
    () =>
      state.tasks
        .filter((t) => t.date >= sevenDaysAgo && t.date <= today)
        .reduce((sum, t) => sum + t.hours, 0),
    [state.tasks, sevenDaysAgo, today]
  );

  const overdueTasks = useMemo(
    () =>
      state.tasks
        .filter((t) => t.date < today && t.status !== 'done')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [state.tasks, today]
  );

  const mistakesBySubject = useMemo(() => {
    const counts: Record<string, number> = {};
    state.mistakes.forEach((m) => {
      counts[m.courseId] = (counts[m.courseId] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [state.mistakes]);

  const savedWeeks = useMemo(() => {
    const set = new Set<string>([weekStart, ...Object.keys(state.reviews)]);
    return Array.from(set).sort().reverse();
  }, [weekStart, state.reviews]);

  const doneCount = state.tasks.filter((t) => t.status === 'done').length;
  const overallPct = state.tasks.length > 0 ? Math.round((doneCount / state.tasks.length) * 100) : 0;

  const handleSelectWeek = (wk: string) => {
    setSelectedWeek(wk);
    setReviewDraft(state.reviews[wk] ?? '');
  };

  const handleSaveReview = () => {
    store.saveWeeklyReview(selectedWeek, reviewDraft);
  };

  const handleDownloadBackup = () => {
    downloadBackupFile(state);
    store.markBackupComplete();
    store.showToast('JSON backup downloaded.');
  };

  const handleCopyBackup = async () => {
    const payload = JSON.stringify(state);
    setPasteText(payload);
    try {
      await navigator.clipboard.writeText(payload);
      store.markBackupComplete();
      store.showToast('Backup copied to clipboard.');
    } catch {
      store.showToast('Backup placed in box below — copy manually.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseAndValidateBackup(String(reader.result ?? ''));
      if (result.ok) {
        store.restoreFromState(result.state);
      } else {
        store.showToast(result.error);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleRestoreFromText = () => {
    if (!pasteText.trim()) {
      store.showToast('Paste backup JSON first.');
      return;
    }
    const result = parseAndValidateBackup(pasteText);
    if (result.ok) {
      store.restoreFromState(result.state);
      setPasteText('');
    } else {
      store.showToast(result.error);
    }
  };

  const handleToggleNotifications = async () => {
    if (state.settings.notificationsEnabled) {
      store.updateSettings({ notificationsEnabled: false });
      return;
    }
    const perm = await requestNotificationPermission();
    if (perm === 'granted') {
      store.updateSettings({ notificationsEnabled: true });
      store.showToast('Timer notifications enabled.');
    } else if (perm === 'unsupported') {
      store.showToast('Notifications are not supported in this browser.');
    } else {
      store.showToast('Notification permission denied in browser settings.');
    }
  };

  const handleResetClick = (kind: 'chapters' | 'all') => {
    if (armedReset !== kind) {
      setArmedReset(kind);
      store.showToast('Tap the same button again to confirm.');
      window.setTimeout(() => setArmedReset((c) => (c === kind ? null : c)), 5000);
      return;
    }
    setArmedReset(null);
    if (kind === 'chapters') {
      store.resetChapters();
    } else {
      store.resetAll();
    }
  };

  const backupDue =
    !state.settings.lastBackupAt ||
    (isSunday() && state.settings.lastBackupAt.slice(0, 10) !== today);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
      {/* Left Column: Stats, Overdue, Reflection History */}
      <div className="space-y-4 lg:col-span-7">
        {/* Weekly Hero Summary */}
        <section className="rounded-[24px] bg-gradient-to-br from-[#13203B] via-[#192D54] to-[#213B70] p-5 text-white shadow-lg shadow-[#13203B]/15">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-white/75">Last 7 days</p>
              <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-white tabular-nums">
                {formatMinutes(loggedMinutes)}{' '}
                <span className="text-lg font-medium text-white/65">
                  / {formatHours(plannedHours)}
                </span>
              </h1>
              <p className="mt-1 text-xs text-white/75 tabular-nums">
                {recentSessions.length} rounds logged · {overdueTasks.length} overdue tasks ·{' '}
                {Math.round(loggedHours * 10) / 10} h actual
              </p>
            </div>
            <ProgressRing
              percent={overallPct}
              size={80}
              strokeWidth={7}
              trackColor="rgba(255,255,255,0.16)"
              accentColor="#F2A900"
              lightText
            />
          </div>
        </section>

        {/* Backup reminder notice (subtle, only when Sunday or never backed up) */}
        {backupDue && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E89B0C]/35 bg-[#E89B0C]/10 px-4 py-3 text-sm text-[#13203B] dark:bg-[#F2A900]/10 dark:text-[#EDF0F7]">
            <span className="text-xs font-medium">
              {isSunday()
                ? 'Sunday reminder — download a fresh backup.'
                : 'No backup saved yet — keep a copy of your plan.'}
            </span>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="min-h-[36px] shrink-0 rounded-lg bg-[#E89B0C] px-3 text-xs font-bold text-[#13203B] hover:bg-[#D08500] whitespace-nowrap"
            >
              Export JSON
            </button>
          </div>
        )}

        {/* Overdue Unfinished Tasks */}
        {overdueTasks.length > 0 && (
          <section className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
            <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
              Unfinished past tasks ({overdueTasks.length})
            </h2>
            <div className="mt-2.5 divide-y divide-[#E4E7EE] dark:divide-[#24304A]">
              {overdueTasks.map((t) => (
                <div key={t.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs">
                    <span className="font-mono-num text-[#5C667A] dark:text-[#93A0B8]">
                      {formatNiceDate(t.date)}
                    </span>
                    <span className="text-[#5C667A]" aria-hidden="true">·</span>
                    <span className="font-semibold" style={{ color: getSubjectColor(t.courseId) }}>
                      {getSubjectName(t.courseId)}
                    </span>
                    <span className="text-[#5C667A]" aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#5C667A] dark:text-[#93A0B8]">
                      {formatHours(t.hours)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#13203B] dark:text-[#EDF0F7]">{t.text}</p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => store.toggleTaskDone(t.id)}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl bg-[#E89B0C] px-3 text-xs font-bold text-[#13203B] hover:bg-[#D08500]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Done</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => store.moveTask(t.id)}
                      className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-[#E4E7EE] bg-white px-3 text-xs font-semibold text-[#13203B] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
                    >
                      <CornerDownRight className="h-3.5 w-3.5" />
                      <span>Auto-move</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Mistakes by Subject */}
        {mistakesBySubject.length > 0 && (
          <section className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
            <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
              Mistake breakdown
            </h2>
            <div className="mt-3 space-y-2.5">
              {mistakesBySubject.map(([courseId, count]) => {
                const max = mistakesBySubject[0][1];
                const pct = Math.round((count / max) * 100);
                return (
                  <div key={courseId}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold" style={{ color: getSubjectColor(courseId) }}>
                        {getSubjectName(courseId)}
                      </span>
                      <span className="font-mono-num text-[#5C667A] dark:text-[#93A0B8]">
                        {count} {count === 1 ? 'mistake' : 'mistakes'}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EFF2F6] dark:bg-[#1A243B]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: getSubjectColor(courseId) }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Weekly Reflection History */}
        <section className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
              Weekly reflection
            </h2>
            <select
              value={selectedWeek}
              onChange={(e) => handleSelectWeek(e.target.value)}
              aria-label="Choose review week"
              className="min-h-[38px] rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] px-2.5 text-xs font-medium text-[#13203B] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
            >
              {savedWeeks.map((wk) => (
                <option key={wk} value={wk}>
                  Week of {formatNiceDate(wk)}
                  {wk === weekStart ? ' (current)' : ''}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={reviewDraft}
            onChange={(e) => setReviewDraft(e.target.value)}
            rows={3}
            placeholder="One clear change to improve next week…"
            className="mt-3 w-full resize-none rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] p-3 text-sm text-[#13203B] placeholder:text-[#5C667A]/70 dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7] dark:placeholder:text-[#93A0B8]/70"
          />
          <button
            type="button"
            onClick={handleSaveReview}
            className="mt-2.5 inline-flex min-h-[42px] w-full items-center justify-center rounded-xl bg-[#13203B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1F3664] dark:bg-[#F2A900] dark:text-[#13203B]"
          >
            Save review
          </button>
        </section>
      </div>

      {/* Right Column: Settings, Timer, Backup, Install, Reset */}
      <div className="space-y-4 lg:col-span-5">
        {/* Customize Plan */}
        <section className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
                Plan settings
              </h2>
              <p className="mt-0.5 text-xs text-[#5C667A] dark:text-[#93A0B8]">
                Finals: {formatNiceDate(state.settings.examDate)} · {state.subjects.length} subjects
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenSheet({ type: 'customize-plan' })}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-[#EFF2F6] px-3 text-xs font-semibold text-[#13203B] hover:bg-[#E4E7EE] dark:bg-[#1A243B] dark:text-[#EDF0F7] whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Customize</span>
            </button>
          </div>
          <div className="mt-3">
            <PWAInstallButton
              variant="card"
              onShowIOSGuide={() => onOpenSheet({ type: 'ios-install' })}
            />
          </div>
        </section>

        {/* Timer & Alerts */}
        <section className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
          <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
            Timer and alerts
          </h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <label className="text-xs text-[#5C667A] dark:text-[#93A0B8]">
              Focus (min)
              <input
                type="number"
                min={1}
                max={120}
                value={state.settings.focusMin}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value) || 25);
                  store.updateSettings({ focusMin: v });
                }}
                className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] px-2.5 text-sm font-semibold text-[#13203B] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
              />
            </label>
            <label className="text-xs text-[#5C667A] dark:text-[#93A0B8]">
              Short (min)
              <input
                type="number"
                min={1}
                max={60}
                value={state.settings.shortBreakMin}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value) || 5);
                  store.updateSettings({ shortBreakMin: v });
                }}
                className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] px-2.5 text-sm font-semibold text-[#13203B] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
              />
            </label>
            <label className="text-xs text-[#5C667A] dark:text-[#93A0B8]">
              Long (min)
              <input
                type="number"
                min={1}
                max={90}
                value={state.settings.longBreakMin}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value) || 15);
                  store.updateSettings({ longBreakMin: v });
                }}
                className="font-mono-num mt-1 min-h-[42px] w-full rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] px-2.5 text-sm font-semibold text-[#13203B] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
              />
            </label>
          </div>

          <div className="mt-3 divide-y divide-[#E4E7EE] dark:divide-[#24304A]">
            <button
              type="button"
              onClick={() => store.updateSettings({ soundEnabled: !state.settings.soundEnabled })}
              className="flex min-h-[44px] w-full items-center justify-between text-sm"
            >
              <span className="flex items-center gap-2.5 text-[#13203B] dark:text-[#EDF0F7]">
                <Volume2 className="h-4 w-4 text-[#5C667A] dark:text-[#93A0B8]" />
                Sound chime
              </span>
              <span className={`text-xs font-semibold ${state.settings.soundEnabled ? 'text-[#C98100] dark:text-[#F2A900]' : 'text-[#5C667A]'}`}>
                {state.settings.soundEnabled ? 'On' : 'Off'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => store.updateSettings({ vibrateEnabled: !state.settings.vibrateEnabled })}
              className="flex min-h-[44px] w-full items-center justify-between text-sm"
            >
              <span className="flex items-center gap-2.5 text-[#13203B] dark:text-[#EDF0F7]">
                <Vibrate className="h-4 w-4 text-[#5C667A] dark:text-[#93A0B8]" />
                Haptic feedback
              </span>
              <span className={`text-xs font-semibold ${state.settings.vibrateEnabled ? 'text-[#C98100] dark:text-[#F2A900]' : 'text-[#5C667A]'}`}>
                {state.settings.vibrateEnabled ? 'On' : 'Off'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => store.updateSettings({ wakeLockEnabled: !state.settings.wakeLockEnabled })}
              className="flex min-h-[44px] w-full items-center justify-between text-sm"
            >
              <span className="flex items-center gap-2.5 text-[#13203B] dark:text-[#EDF0F7]">
                <SunMedium className="h-4 w-4 text-[#5C667A] dark:text-[#93A0B8]" />
                Keep screen awake
              </span>
              <span className={`text-xs font-semibold ${state.settings.wakeLockEnabled ? 'text-[#C98100] dark:text-[#F2A900]' : 'text-[#5C667A]'}`}>
                {state.settings.wakeLockEnabled ? 'On' : 'Off'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleToggleNotifications}
              className="flex min-h-[44px] w-full items-center justify-between text-sm"
            >
              <span className="flex items-center gap-2.5 text-[#13203B] dark:text-[#EDF0F7]">
                <Bell className="h-4 w-4 text-[#5C667A] dark:text-[#93A0B8]" />
                Timer notifications
              </span>
              <span className={`text-xs font-semibold ${state.settings.notificationsEnabled ? 'text-[#C98100] dark:text-[#F2A900]' : 'text-[#5C667A]'}`}>
                {state.settings.notificationsEnabled ? 'On' : 'Off'}
              </span>
            </button>
          </div>
        </section>

        {/* Backup & Restore */}
        <section className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
          <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
            Backup and restore
          </h2>
          <p className="mt-0.5 text-xs text-[#5C667A] dark:text-[#93A0B8]">
            {state.settings.lastBackupAt
              ? `Last backup: ${formatRelativeDate(state.settings.lastBackupAt)}`
              : 'All data stays offline on this device.'}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#E89B0C] px-3 text-xs font-bold text-[#13203B] hover:bg-[#D08500]"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E4E7EE] bg-white px-3 text-xs font-semibold text-[#13203B] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
            >
              <Upload className="h-4 w-4 shrink-0" />
              <span>Import file</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          <textarea
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            rows={2}
            placeholder="Or paste backup JSON text…"
            className="mt-3 w-full resize-none rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] p-2.5 text-xs font-mono text-[#13203B] placeholder:font-sans placeholder:text-[#5C667A]/70 dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
          />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyBackup}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E4E7EE] text-xs font-medium text-[#13203B] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:text-[#EDF0F7] dark:hover:bg-[#1A243B]"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy JSON</span>
            </button>
            <button
              type="button"
              onClick={handleRestoreFromText}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#E4E7EE] text-xs font-medium text-[#13203B] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:text-[#EDF0F7] dark:hover:bg-[#1A243B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore text</span>
            </button>
          </div>
        </section>

        {/* Reset & Welcome */}
        <section className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
              Reset
            </h2>
            <button
              type="button"
              onClick={onShowWelcome}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[#5C667A] hover:text-[#13203B] dark:text-[#93A0B8] dark:hover:text-[#EDF0F7]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Show intro</span>
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleResetClick('chapters')}
              className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                armedReset === 'chapters'
                  ? 'border-amber-500 bg-amber-500 text-[#13203B]'
                  : 'border-[#E4E7EE] text-[#13203B] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:text-[#EDF0F7] dark:hover:bg-[#1A243B]'
              }`}
            >
              {armedReset === 'chapters' ? 'Confirm reset' : 'Reset chapters'}
            </button>
            <button
              type="button"
              onClick={() => handleResetClick('all')}
              className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                armedReset === 'all'
                  ? 'border-rose-600 bg-rose-600 text-white'
                  : 'border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/30'
              }`}
            >
              {armedReset === 'all' ? 'Confirm erase' : 'Erase activity'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
