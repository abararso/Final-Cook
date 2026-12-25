import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Square,
  Trash2,
} from 'lucide-react';
import type { ExamStore } from '../store/useExamStore';
import type { ActiveSheet, StudyTask, TimerMode } from '../types';
import {
  addDays,
  diffDays,
  formatClock,
  formatHours,
  formatMinutes,
  formatNiceDate,
  formatShortDay,
  todayISO,
} from '../utils/dates';
import { ProgressRing } from './ProgressRing';
import { SwipeableTaskCard } from './SwipeableTaskCard';

interface TodayViewProps {
  store: ExamStore;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onOpenSheet: (sheet: ActiveSheet) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  store,
  selectedDate,
  onSelectDate,
  onOpenSheet,
}) => {
  const { state, remainingMs, getSubjectColor, getSubjectName } = store;
  const [routineInput, setRoutineInput] = useState('');
  const daySwipeRef = useRef<{ x: number; y: number } | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const today = todayISO();
  const daysToFinals = Math.max(0, diffDays(today, state.settings.examDate));

  const dayTasks = useMemo(
    () => state.tasks.filter((t) => t.date === selectedDate),
    [state.tasks, selectedDate]
  );

  const primaryCourseId = dayTasks[0]?.courseId ?? state.subjects[0]?.id ?? 'Math';
  const plannedHours = dayTasks.reduce((sum, t) => sum + t.hours, 0);
  const isHeavyDay = plannedHours > 6;

  // All unique dates sorted for timeline strip (fall back to a 14-day window if user deleted tasks)
  const timelineDates = useMemo(() => {
    const set = new Set<string>(state.tasks.map((t) => t.date));
    const arr = Array.from(set).sort();
    return arr;
  }, [state.tasks]);

  // Horizontal date scroller window centered around selectedDate
  const scrollerDates = useMemo(() => {
    const list: string[] = [];
    for (let i = -3; i <= 5; i++) {
      list.push(addDays(selectedDate, i));
    }
    return list;
  }, [selectedDate]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const activeBtn = el.querySelector<HTMLButtonElement>('[data-active-date="true"]');
    if (activeBtn) {
      activeBtn.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedDate]);

  // Logged focus sessions on selectedDate
  const daySessions = useMemo(
    () => state.sessions.filter((s) => s.date === selectedDate),
    [state.sessions, selectedDate]
  );
  const dayMinutes = daySessions.reduce((sum, s) => sum + s.minutes, 0);

  // Overall completion stats
  const totalTasks = state.tasks.length;
  const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
  const overallPercent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

  // Due mistakes for today's subject (and count of any other due mistakes)
  const dueMistakes = useMemo(() => {
    return state.mistakes.filter(
      (m) => m.dueDate && m.dueDate <= selectedDate && m.courseId === primaryCourseId
    );
  }, [state.mistakes, selectedDate, primaryCourseId]);

  const otherDueCount = useMemo(() => {
    return state.mistakes.filter(
      (m) => m.dueDate && m.dueDate <= selectedDate && m.courseId !== primaryCourseId
    ).length;
  }, [state.mistakes, selectedDate, primaryCourseId]);

  const dayRoutines = useMemo(
    () => state.routines.filter((r) => r.date === selectedDate),
    [state.routines, selectedDate]
  );

  // Swipe left/right on date header area to jump days
  const handleDayPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    daySwipeRef.current = { x: e.clientX, y: e.clientY };
  };
  const handleDayPointerUp = (e: React.PointerEvent) => {
    if (!daySwipeRef.current) return;
    const dx = e.clientX - daySwipeRef.current.x;
    const dy = e.clientY - daySwipeRef.current.y;
    daySwipeRef.current = null;
    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      onSelectDate(addDays(selectedDate, dx < 0 ? 1 : -1));
    }
  };

  const timer = state.timer;
  const nextBreakMode: TimerMode =
    timer.completedFocusCount > 0 && timer.completedFocusCount % 4 === 0 ? 'long' : 'short';

  const modeLabel = (m: TimerMode) =>
    m === 'focus' ? 'Focus' : m === 'short' ? 'Short' : 'Long';

  const handleRoutineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routineInput.trim()) return;
    store.addRoutine(selectedDate, routineInput);
    setRoutineInput('');
  };

  const handlePickDate = (task: StudyTask) => {
    onOpenSheet({ type: 'pick-date', task });
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-5">
      {/* Left Column: Focus Hero Card + Date Scroller */}
      <div className="space-y-4 lg:col-span-7">
        {/* Deep Navy Focus Hero Card */}
        <section
          onPointerDown={handleDayPointerDown}
          onPointerUp={handleDayPointerUp}
          className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#13203B] via-[#192D54] to-[#213B70] p-5 text-white shadow-lg shadow-[#13203B]/15 touch-pan-y sm:p-6"
        >
          {/* Subtle top warm radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#F2A900]/20 blur-3xl"
          />

          <div className="relative">
            {/* Top metadata row (unboxed) */}
            <div className="flex items-center justify-between gap-3 text-xs text-white/75">
              <span className="font-mono-num font-semibold text-[#F2A900]">
                {daysToFinals === 0 ? 'Finals day' : `${daysToFinals} days to finals`}
              </span>
              <span className="truncate">{formatNiceDate(selectedDate)}</span>
            </div>

            <div className="mt-2 flex items-end justify-between gap-3">
              <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                {dayTasks.length > 0 ? getSubjectName(primaryCourseId) : 'Free day'}
              </h1>
              {selectedDate !== today && (
                <button
                  type="button"
                  onClick={() => onSelectDate(today)}
                  className="inline-flex min-h-[36px] shrink-0 items-center rounded-xl bg-white/12 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
                >
                  Jump to today
                </button>
              )}
            </div>

            {/* Interactive Sprint Timeline Strip */}
            {timelineDates.length > 0 && (
              <div
                className="mt-4 flex items-center gap-[3px]"
                role="group"
                aria-label="Study plan timeline"
              >
                {timelineDates.map((d) => {
                  const list = state.tasks.filter((t) => t.date === d);
                  const allDone = list.length > 0 && list.every((t) => t.status === 'done');
                  const isCurrent = d === selectedDate;
                  const col = getSubjectColor(list[0]?.courseId ?? 'Math');
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onSelectDate(d)}
                      title={`${formatNiceDate(d)} · ${getSubjectName(list[0]?.courseId ?? '')}`}
                      aria-label={`Open ${formatNiceDate(d)}`}
                      className={`h-2.5 flex-1 rounded-[3px] transition-all ${
                        isCurrent ? 'scale-y-[1.8] opacity-100 ring-1 ring-white/80' : allDone ? 'opacity-100' : 'opacity-40 hover:opacity-75'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  );
                })}
              </div>
            )}

            {/* Mode Segmented Control */}
            <div className="mt-5 inline-flex w-full rounded-xl bg-white/10 p-1">
              {(['focus', 'short', 'long'] as TimerMode[]).map((m) => {
                const active = timer.mode === m;
                const mins =
                  m === 'focus'
                    ? state.settings.focusMin
                    : m === 'short'
                      ? state.settings.shortBreakMin
                      : state.settings.longBreakMin;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => store.switchTimerMode(m)}
                    className={`min-h-[38px] flex-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#13203B] shadow-sm'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    {modeLabel(m)} · {mins}m
                  </button>
                );
              })}
            </div>

            {/* Clock Readout */}
            <div className="mt-5 text-center">
              <div
                aria-live="polite"
                className="font-mono-num text-[56px] font-bold leading-none tracking-tight text-[#F2A900] sm:text-[64px]"
              >
                {timer.ringing ? '00:00' : formatClock(remainingMs)}
              </div>
              <p className="mt-2 text-xs text-white/75">
                {timer.ringing
                  ? timer.mode === 'focus'
                    ? 'Focus round logged. Time for a break.'
                    : 'Break complete. Ready for another round.'
                  : timer.running
                    ? state.settings.wakeLockEnabled
                      ? `${modeLabel(timer.mode)} running · Screen kept awake`
                      : `${modeLabel(timer.mode)} running`
                    : `${daySessions.length} rounds · ${formatMinutes(dayMinutes)} logged · ${formatHours(plannedHours)} planned`}
              </p>
              {isHeavyDay && !timer.running && (
                <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#FBD371]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Heavy day ({formatHours(plannedHours)}) — consider moving a task</span>
                </p>
              )}
            </div>

            {/* Timer Action Buttons */}
            <div className="mt-5 flex items-center gap-2.5">
              {timer.ringing ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      store.startTimer(
                        timer.mode === 'focus' ? nextBreakMode : 'focus',
                        primaryCourseId
                      )
                    }
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#F2A900] px-4 text-sm font-bold text-[#13203B] transition-colors hover:bg-[#F6B926] active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{timer.mode === 'focus' ? `Start ${nextBreakMode} break` : 'Next focus'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={store.addFiveMinutes}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-white/15 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/25 active:scale-[0.98] whitespace-nowrap"
                  >
                    +5 min
                  </button>
                </>
              ) : timer.running ? (
                <>
                  <button
                    type="button"
                    onClick={store.pauseTimer}
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#F2A900] px-4 text-sm font-bold text-[#13203B] transition-colors hover:bg-[#F6B926] active:scale-[0.98]"
                  >
                    <Pause className="h-4 w-4 fill-current" />
                    <span>Pause</span>
                  </button>
                  <button
                    type="button"
                    onClick={store.addFiveMinutes}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-white/15 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
                  >
                    +5 min
                  </button>
                  <button
                    type="button"
                    onClick={store.stopTimer}
                    aria-label="Stop and reset timer"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
                  >
                    <Square className="h-4 w-4 fill-current" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => store.startTimer(undefined, primaryCourseId)}
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#F2A900] px-4 text-sm font-bold text-[#13203B] transition-colors hover:bg-[#F6B926] active:scale-[0.98]"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>{timer.pausedRemainingMs !== null ? 'Resume' : `Start ${modeLabel(timer.mode)}`}</span>
                  </button>
                  {timer.pausedRemainingMs !== null && (
                    <button
                      type="button"
                      onClick={store.stopTimer}
                      aria-label="Reset timer"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* Horizontal Date Scroller with Prev/Next */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, -1))}
            aria-label="Previous day"
            className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E7EE] bg-white text-[#5C667A] transition-colors hover:text-[#13203B] dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#93A0B8] dark:hover:text-[#EDF0F7]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div
            ref={scrollerRef}
            className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
          >
            {scrollerDates.map((d) => {
              const info = formatShortDay(d);
              const active = d === selectedDate;
              const list = state.tasks.filter((t) => t.date === d);
              const color = list[0] ? getSubjectColor(list[0].courseId) : undefined;
              const allDone = list.length > 0 && list.every((t) => t.status === 'done');
              return (
                <button
                  key={d}
                  type="button"
                  data-active-date={active ? 'true' : undefined}
                  onClick={() => onSelectDate(d)}
                  className={`flex min-h-[56px] min-w-[46px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-2 transition-colors ${
                    active
                      ? 'border-[#13203B] bg-[#13203B] text-white dark:border-[#F2A900] dark:bg-[#F2A900] dark:text-[#13203B]'
                      : 'border-[#E4E7EE] bg-white text-[#5C667A] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]'
                  }`}
                >
                  <span className="text-[10px] font-medium leading-none opacity-80">
                    {info.weekday}
                  </span>
                  <span className="font-mono-num text-sm font-bold leading-tight">
                    {info.day}
                  </span>
                  <span
                    className={`h-1 w-4 rounded-full ${allDone ? 'opacity-100' : color ? 'opacity-70' : 'opacity-0'}`}
                    style={{ backgroundColor: active ? (allDone ? '#10B981' : '#F2A900') : color }}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, 1))}
            aria-label="Next day"
            className="flex h-11 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E4E7EE] bg-white text-[#5C667A] transition-colors hover:text-[#13203B] dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#93A0B8] dark:hover:text-[#EDF0F7]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Sprint Summary Strip */}
        <section className="flex items-center gap-4 rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
          <ProgressRing percent={overallPercent} size={76} strokeWidth={7} />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
              Overall sprint progress
            </h2>
            <p className="mt-0.5 text-sm text-[#5C667A] tabular-nums dark:text-[#93A0B8]">
              {doneTasks} of {totalTasks} tasks completed
            </p>
            <p className="mt-1 text-xs text-[#5C667A] tabular-nums dark:text-[#93A0B8]">
              {state.sessions.length} total focus sessions ·{' '}
              {formatMinutes(state.sessions.reduce((s, x) => s + x.minutes, 0))} logged
            </p>
          </div>
        </section>
      </div>

      {/* Right Column: Daily Tasks, Redo First, Routine */}
      <div className="space-y-5 lg:col-span-5">
        {/* Tasks Section */}
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
                Today&apos;s plan
              </h2>
              <p className="text-xs text-[#5C667A] dark:text-[#93A0B8]">
                Swipe right to finish · left to edit or delete
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenSheet({
                  type: 'quick-add',
                  initialKind: 'task',
                  defaultDate: selectedDate,
                  defaultCourseId: primaryCourseId,
                })
              }
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#E4E7EE] bg-white px-3 text-xs font-semibold text-[#13203B] transition-colors hover:bg-[#EFF2F6] dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#EDF0F7] dark:hover:bg-[#1A243B] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add task</span>
            </button>
          </div>

          {dayTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D3D8E3] bg-white/70 p-6 text-center dark:border-[#24304A] dark:bg-[#131B2E]/60">
              <p className="text-sm font-medium text-[#13203B] dark:text-[#EDF0F7]">
                No tasks scheduled for {formatNiceDate(selectedDate)}
              </p>
              <p className="mt-1 text-xs text-[#5C667A] dark:text-[#93A0B8]">
                Rest up, review mistakes, or add a study block.
              </p>
              <button
                type="button"
                onClick={() =>
                  onOpenSheet({
                    type: 'quick-add',
                    initialKind: 'task',
                    defaultDate: selectedDate,
                  })
                }
                className="mt-3.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#E89B0C] px-4 text-xs font-bold text-[#13203B] transition-colors hover:bg-[#D08500]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add study task</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {dayTasks.map((task) => (
                <SwipeableTaskCard
                  key={task.id}
                  task={task}
                  subjectName={getSubjectName(task.courseId)}
                  subjectColor={getSubjectColor(task.courseId)}
                  onToggleDone={store.toggleTaskDone}
                  onLowEnergy={(id) => store.setTaskStatus(id, 'partial')}
                  onAutoMove={(id) => store.moveTask(id)}
                  onPickDate={handlePickDate}
                  onEdit={(t) => onOpenSheet({ type: 'edit-task', task: t })}
                  onDelete={store.deleteTask}
                />
              ))}
            </div>
          )}
        </section>

        {/* Redo First: Spaced Repetition Mistakes */}
        {(dueMistakes.length > 0 || otherDueCount > 0) && (
          <section>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
                Redo first
              </h2>
              {otherDueCount > 0 && (
                <span className="text-xs text-[#5C667A] dark:text-[#93A0B8]">
                  {otherDueCount} more due in Log
                </span>
              )}
            </div>
            <div className="space-y-2.5">
              {dueMistakes.map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-[#E4E7EE] bg-white p-3.5 dark:border-[#24304A] dark:bg-[#131B2E]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold" style={{ color: getSubjectColor(m.courseId) }}>
                      {getSubjectName(m.courseId)}
                    </span>
                    <span className="text-[#5C667A] dark:text-[#93A0B8]">
                      Step {m.stage + 1} of 3
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#13203B] dark:text-[#EDF0F7]">{m.note}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => store.reviewMistake(m.id)}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E89B0C] px-3 text-xs font-bold text-[#13203B] hover:bg-[#D08500]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Reviewed</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSheet({ type: 'edit-mistake', mistake: m })}
                      aria-label="Edit mistake"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E4E7EE] text-[#5C667A] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Daily Routine Checklist */}
        <section className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
          <h2 className="font-display text-base font-bold text-[#13203B] dark:text-[#EDF0F7]">
            Daily routine
          </h2>

          {dayRoutines.length > 0 && (
            <ul className="mt-2.5 divide-y divide-[#E4E7EE] dark:divide-[#24304A]">
              {dayRoutines.map((item) => (
                <li key={item.id} className="flex items-center gap-2 py-2">
                  <button
                    type="button"
                    onClick={() => store.toggleRoutine(item.id)}
                    className="flex min-h-[40px] flex-1 items-center gap-3 text-left"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        item.done
                          ? 'border-[#E89B0C] bg-[#E89B0C] text-[#13203B]'
                          : 'border-[#C6CDD9] bg-transparent dark:border-[#3A4766]'
                      }`}
                    >
                      {item.done && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                    </span>
                    <span
                      className={`text-sm ${
                        item.done
                          ? 'text-[#5C667A] line-through dark:text-[#93A0B8]'
                          : 'text-[#13203B] dark:text-[#EDF0F7]'
                      }`}
                    >
                      {item.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSheet({ type: 'edit-routine', routine: item })}
                    aria-label="Edit routine"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5C667A] hover:bg-[#EFF2F6] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => store.deleteRoutine(item.id)}
                    aria-label="Delete routine"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5C667A] hover:bg-rose-50 hover:text-rose-600 dark:text-[#93A0B8] dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleRoutineSubmit} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={routineInput}
              onChange={(e) => setRoutineInput(e.target.value)}
              placeholder="Gym, lab prep, sleep target…"
              aria-label="Add daily routine item"
              className="min-h-[44px] flex-1 rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] px-3 text-sm text-[#13203B] placeholder:text-[#5C667A]/70 dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7] dark:placeholder:text-[#93A0B8]/70"
            />
            <button
              type="submit"
              aria-label="Add routine item"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#13203B] text-white transition-colors hover:bg-[#1F3664] dark:bg-[#F2A900] dark:text-[#13203B]"
            >
              <Plus className="h-5 w-5" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
