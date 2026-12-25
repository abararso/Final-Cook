import { useCallback, useEffect, useRef, useState } from 'react';
import { createInitialState, LEGACY_STORAGE_KEY, PHASE_TWO_START, STORAGE_KEY } from '../data/seed';
import type {
  AppSettings,
  Chapter,
  ExamRunState,
  Mistake,
  Note,
  RoutineItem,
  StudyTask,
  Subject,
  TaskStatus,
  TimerMode,
  ToastNotice,
} from '../types';
import {
  createWakeLockController,
  playTimerChime,
  showTimerNotification,
  triggerHaptic,
  unlockAudioOnGesture,
} from '../utils/alerts';
import { parseAndValidateBackup } from '../utils/backup';
import { addDays, formatNiceDate, generateId, isWeekend, todayISO } from '../utils/dates';

function loadInitialState(): ExamRunState {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = parseAndValidateBackup(rawV2);
      if (parsed.ok) return parsed.state;
    }
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const migrated = parseAndValidateBackup(rawV1);
      if (migrated.ok) return migrated.state;
    }
  } catch {
    // Fallback to initial state
  }
  return createInitialState();
}

export function getModeDurationMs(mode: TimerMode, settings: AppSettings): number {
  const mins =
    mode === 'focus'
      ? settings.focusMin
      : mode === 'short'
        ? settings.shortBreakMin
        : settings.longBreakMin;
  return Math.max(1, mins) * 60 * 1000;
}

export function useExamStore() {
  const [state, setState] = useState<ExamRunState>(loadInitialState);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const toastTimeoutRef = useRef<number | null>(null);
  const wakeLockRef = useRef(createWakeLockController());

  const showToast = useCallback((message: string, undoLabel?: string, onUndo?: () => void) => {
    if (toastTimeoutRef.current) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    const id = generateId('toast');
    setToast({ id, message, undoLabel, onUndo });
    toastTimeoutRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, onUndo ? 5500 : 3200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    setToast(null);
  }, []);

  // Persist to localStorage whenever state updates
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showToast('Storage is full. Download a JSON backup.');
    }
  }, [state, showToast]);

  // Apply light/dark/system theme class on <html>
  useEffect(() => {
    const apply = () => {
      const pref = state.settings.theme;
      const systemDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = pref === 'dark' || (pref === 'system' && systemDark);
      document.documentElement.classList.toggle('dark', isDark);
      const themeMeta = document.querySelectorAll('meta[name="theme-color"]');
      themeMeta.forEach((m) => {
        if (!m.getAttribute('media')) {
          m.setAttribute('content', isDark ? '#0B1120' : '#F6F7FA');
        }
      });
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.settings.theme]);

  // Manage Screen Wake Lock while timer is actively running
  useEffect(() => {
    const shouldLock = state.timer.running && !state.timer.ringing && state.settings.wakeLockEnabled;
    if (shouldLock) {
      wakeLockRef.current.acquire();
    } else {
      wakeLockRef.current.release();
    }

    const handleVis = () => {
      if (document.visibilityState === 'visible' && shouldLock) {
        wakeLockRef.current.acquire();
      }
    };
    document.addEventListener('visibilitychange', handleVis);
    return () => {
      document.removeEventListener('visibilitychange', handleVis);
    };
  }, [state.timer.running, state.timer.ringing, state.settings.wakeLockEnabled]);

  // Release wake lock on unmount
  useEffect(() => {
    const controller = wakeLockRef.current;
    return () => {
      controller.release();
    };
  }, []);

  // High-accuracy persistent timer tick
  useEffect(() => {
    if (!state.timer.running || state.timer.ringing || !state.timer.targetEndTime) {
      return;
    }

    const check = () => {
      const current = Date.now();
      setNowTick(current);

      if (state.timer.targetEndTime && current >= state.timer.targetEndTime) {
        const finishedMode = state.timer.mode;
        const focusMinutes = state.settings.focusMin;
        const activeCourse = state.timer.activeCourseId || 'General';

        setState((prev) => {
          if (!prev.timer.running || prev.timer.ringing) return prev;
          const nextSessions =
            finishedMode === 'focus'
              ? [
                  ...prev.sessions,
                  {
                    id: generateId('sess'),
                    date: todayISO(),
                    courseId: activeCourse,
                    minutes: focusMinutes,
                    completedAt: new Date().toISOString(),
                  },
                ]
              : prev.sessions;
          return {
            ...prev,
            sessions: nextSessions,
            timer: {
              ...prev.timer,
              running: false,
              ringing: true,
              targetEndTime: null,
              pausedRemainingMs: 0,
              completedFocusCount:
                finishedMode === 'focus'
                  ? prev.timer.completedFocusCount + 1
                  : prev.timer.completedFocusCount,
            },
          };
        });

        if (state.settings.soundEnabled) playTimerChime();
        if (state.settings.vibrateEnabled) triggerHaptic([280, 120, 280, 120, 360]);
        if (state.settings.notificationsEnabled) {
          if (finishedMode === 'focus') {
            showTimerNotification('Focus round complete', `${focusMinutes} minutes logged. Ready for a break?`);
          } else {
            showTimerNotification('Break finished', 'Ready to start your next focus block?');
          }
        }
      }
    };

    check();
    const id = window.setInterval(check, 250);
    return () => window.clearInterval(id);
  }, [
    state.timer.running,
    state.timer.ringing,
    state.timer.targetEndTime,
    state.timer.mode,
    state.timer.activeCourseId,
    state.settings.focusMin,
    state.settings.soundEnabled,
    state.settings.vibrateEnabled,
    state.settings.notificationsEnabled,
  ]);

  const remainingMs = (() => {
    const t = state.timer;
    if (t.ringing) return 0;
    if (t.running && t.targetEndTime) {
      return Math.max(0, t.targetEndTime - nowTick);
    }
    if (t.pausedRemainingMs !== null) {
      return Math.max(0, t.pausedRemainingMs);
    }
    return getModeDurationMs(t.mode, state.settings);
  })();

  // Timer actions
  const startTimer = useCallback((mode?: TimerMode, courseId?: string) => {
    unlockAudioOnGesture();
    if (state.settings.vibrateEnabled) triggerHaptic(18);
    setState((prev) => {
      const nextMode = mode ?? prev.timer.mode;
      const shouldResetDuration =
        mode !== undefined ||
        prev.timer.ringing ||
        prev.timer.pausedRemainingMs === null ||
        prev.timer.pausedRemainingMs <= 0;
      const duration = shouldResetDuration
        ? getModeDurationMs(nextMode, prev.settings)
        : prev.timer.pausedRemainingMs!;
      return {
        ...prev,
        timer: {
          ...prev.timer,
          mode: nextMode,
          running: true,
          ringing: false,
          targetEndTime: Date.now() + duration,
          pausedRemainingMs: null,
          activeCourseId: courseId ?? prev.timer.activeCourseId,
        },
      };
    });
    setNowTick(Date.now());
  }, [state.settings.vibrateEnabled]);

  const pauseTimer = useCallback(() => {
    if (state.settings.vibrateEnabled) triggerHaptic(12);
    setState((prev) => {
      if (!prev.timer.running || !prev.timer.targetEndTime) return prev;
      const rem = Math.max(0, prev.timer.targetEndTime - Date.now());
      return {
        ...prev,
        timer: {
          ...prev.timer,
          running: false,
          targetEndTime: null,
          pausedRemainingMs: rem,
        },
      };
    });
  }, [state.settings.vibrateEnabled]);

  const stopTimer = useCallback(() => {
    if (state.settings.vibrateEnabled) triggerHaptic(15);
    setState((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        mode: 'focus',
        running: false,
        ringing: false,
        targetEndTime: null,
        pausedRemainingMs: null,
      },
    }));
  }, [state.settings.vibrateEnabled]);

  const addFiveMinutes = useCallback(() => {
    unlockAudioOnGesture();
    if (state.settings.vibrateEnabled) triggerHaptic(14);
    const fiveMin = 5 * 60 * 1000;
    setState((prev) => {
      const baseEnd = prev.timer.running && prev.timer.targetEndTime
        ? Math.max(prev.timer.targetEndTime, Date.now())
        : Date.now() + (prev.timer.ringing ? 0 : (prev.timer.pausedRemainingMs ?? getModeDurationMs(prev.timer.mode, prev.settings)));
      return {
        ...prev,
        timer: {
          ...prev.timer,
          running: true,
          ringing: false,
          targetEndTime: baseEnd + fiveMin,
          pausedRemainingMs: null,
        },
      };
    });
    setNowTick(Date.now());
  }, [state.settings.vibrateEnabled]);

  const switchTimerMode = useCallback((mode: TimerMode) => {
    if (state.settings.vibrateEnabled) triggerHaptic(10);
    setState((prev) => ({
      ...prev,
      timer: {
        ...prev.timer,
        mode,
        running: false,
        ringing: false,
        targetEndTime: null,
        pausedRemainingMs: null,
      },
    }));
  }, [state.settings.vibrateEnabled]);

  // Task CRUD + smart reschedule
  const setTaskStatus = useCallback((taskId: string, status: TaskStatus) => {
    if (state.settings.vibrateEnabled) triggerHaptic(status === 'done' ? [16, 40, 22] : 12);
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
    }));
    if (status === 'partial') {
      showToast('Low-energy day: do 2 rounds and move the rest when ready.');
    }
  }, [state.settings.vibrateEnabled, showToast]);

  const toggleTaskDone = useCallback((taskId: string) => {
    if (state.settings.vibrateEnabled) triggerHaptic(16);
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: t.status === 'done' ? 'todo' : 'done' } : t
      ),
    }));
  }, [state.settings.vibrateEnabled]);

  const addTask = useCallback((task: Omit<StudyTask, 'id' | 'phase'>) => {
    const newTask: StudyTask = {
      ...task,
      id: generateId('task'),
      phase: task.date >= PHASE_TWO_START ? 2 : 1,
    };
    setState((prev) => ({ ...prev, tasks: [...prev.tasks, newTask] }));
    showToast(`Added task for ${formatNiceDate(task.date)}.`);
  }, [showToast]);

  const updateTask = useCallback((taskId: string, updates: Partial<Omit<StudyTask, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextDate = updates.date ?? t.date;
        return {
          ...t,
          ...updates,
          phase: nextDate >= PHASE_TWO_START ? 2 : 1,
        };
      }),
    }));
    showToast('Task updated.');
  }, [showToast]);

  const deleteTask = useCallback((taskId: string) => {
    let removed: StudyTask | undefined;
    setState((prev) => {
      removed = prev.tasks.find((t) => t.id === taskId);
      return { ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) };
    });
    if (removed) {
      const copy = removed;
      showToast('Task removed.', 'Undo', () => {
        setState((prev) => ({ ...prev, tasks: [...prev.tasks, copy] }));
      });
    }
  }, [showToast]);

  const moveTask = useCallback((taskId: string, targetDate?: string) => {
    let message = '';
    setState((prev) => {
      const task = prev.tasks.find((t) => t.id === taskId);
      if (!task) return prev;

      const hrsOn = (list: StudyTask[], d: string) =>
        list.filter((t) => t.date === d).reduce((sum, t) => sum + t.hours, 0);

      if (targetDate) {
        const nextTasks = prev.tasks.map((t) =>
          t.id === taskId
            ? { ...t, date: targetDate, status: 'todo' as TaskStatus, phase: (targetDate >= PHASE_TWO_START ? 2 : 1) as 1 | 2 }
            : t
        );
        const otherDayCourse = prev.tasks.find((t) => t.date === targetDate && t.id !== taskId)?.courseId;
        message =
          otherDayCourse && otherDayCourse !== task.courseId
            ? `Moved to ${formatNiceDate(targetDate)} (${otherDayCourse} day).`
            : `Moved to ${formatNiceDate(targetDate)}.`;
        return { ...prev, tasks: nextTasks };
      }

      // Smart auto-reschedule: split up to 2h/day, cap 6h/day, same subject future days first then weekend days
      const today = todayISO();
      const uniqueDates = Array.from(new Set(prev.tasks.map((t) => t.date)))
        .filter((d) => d > task.date && d >= today && d < prev.settings.examDate)
        .sort();

      let left = task.hours;
      const workingTasks = [...prev.tasks];
      const movedDates: string[] = [];

      const findDayMainCourse = (d: string) =>
        prev.tasks.find((t) => t.date === d)?.courseId;

      for (const sameCourseOnly of [true, false]) {
        for (const d of uniqueDates) {
          if (left <= 0.01) break;
          const mainCourse = findDayMainCourse(d);
          if (sameCourseOnly ? mainCourse !== task.courseId : !isWeekend(d) || mainCourse === task.courseId) {
            continue;
          }
          const room = Math.min(2, 6 - hrsOn(workingTasks, d), left);
          if (room >= 0.5) {
            const rounded = Math.round(room * 2) / 2;
            workingTasks.push({
              ...task,
              id: generateId('task'),
              date: d,
              hours: rounded,
              status: 'todo',
              phase: d >= PHASE_TWO_START ? 2 : 1,
              originId: task.originId ?? task.id,
            });
            left = Math.round((left - rounded) * 2) / 2;
            movedDates.push(formatNiceDate(d));
          }
        }
      }

      if (movedDates.length === 0) {
        message = 'No free capacity found. Pick a date manually.';
        return prev;
      }

      const uniqueLabels = Array.from(new Set(movedDates)).join(', ');
      if (left > 0) {
        message = `Split to ${uniqueLabels}. ${left} h stayed on this day.`;
        return {
          ...prev,
          tasks: workingTasks.map((t) => (t.id === taskId ? { ...t, hours: left } : t)),
        };
      }
      message = `Moved to ${uniqueLabels}.`;
      return {
        ...prev,
        tasks: workingTasks.filter((t) => t.id !== taskId),
      };
    });

    if (message) {
      if (state.settings.vibrateEnabled) triggerHaptic(14);
      showToast(message);
    }
  }, [state.settings.vibrateEnabled, showToast]);

  // Mistakes CRUD & spaced repetition
  const addMistake = useCallback((courseId: string, note: string) => {
    const trimmed = note.trim();
    if (!trimmed) return;
    const item: Mistake = {
      id: generateId('mist'),
      courseId,
      note: trimmed,
      createdAt: todayISO(),
      stage: 0,
      dueDate: addDays(todayISO(), 1),
    };
    setState((prev) => ({ ...prev, mistakes: [item, ...prev.mistakes] }));
    if (state.settings.vibrateEnabled) triggerHaptic(12);
    showToast('Mistake logged. Review tomorrow.');
  }, [state.settings.vibrateEnabled, showToast]);

  const updateMistake = useCallback((id: string, updates: Partial<Pick<Mistake, 'courseId' | 'note' | 'dueDate' | 'stage'>>) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
    showToast('Mistake updated.');
  }, [showToast]);

  const reviewMistake = useCallback((id: string) => {
    if (state.settings.vibrateEnabled) triggerHaptic([14, 30, 18]);
    let nextLabel = '';
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => {
        if (m.id !== id) return m;
        const nextStage = m.stage + 1;
        if (nextStage > 2) {
          nextLabel = 'Mistake cleared.';
          return { ...m, stage: 3, dueDate: '' };
        }
        const days = nextStage === 1 ? 3 : 7;
        const due = addDays(todayISO(), days);
        nextLabel = `Scheduled again for ${formatNiceDate(due)}.`;
        return { ...m, stage: nextStage, dueDate: due };
      }),
    }));
    if (nextLabel) showToast(nextLabel);
  }, [state.settings.vibrateEnabled, showToast]);

  const deleteMistake = useCallback((id: string) => {
    let removed: Mistake | undefined;
    setState((prev) => {
      removed = prev.mistakes.find((m) => m.id === id);
      return { ...prev, mistakes: prev.mistakes.filter((m) => m.id !== id) };
    });
    if (removed) {
      const copy = removed;
      showToast('Mistake deleted.', 'Undo', () => {
        setState((prev) => ({ ...prev, mistakes: [copy, ...prev.mistakes] }));
      });
    }
  }, [showToast]);

  // Notes CRUD
  const addNote = useCallback((courseId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const note: Note = {
      id: generateId('note'),
      courseId,
      text: trimmed,
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
    if (state.settings.vibrateEnabled) triggerHaptic(12);
    showToast('Note saved.');
  }, [state.settings.vibrateEnabled, showToast]);

  const updateNote = useCallback((id: string, updates: Partial<Pick<Note, 'courseId' | 'text'>>) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n
      ),
    }));
    showToast('Note updated.');
  }, [showToast]);

  const deleteNote = useCallback((id: string) => {
    let removed: Note | undefined;
    setState((prev) => {
      removed = prev.notes.find((n) => n.id === id);
      return { ...prev, notes: prev.notes.filter((n) => n.id !== id) };
    });
    if (removed) {
      const copy = removed;
      showToast('Note deleted.', 'Undo', () => {
        setState((prev) => ({ ...prev, notes: [copy, ...prev.notes] }));
      });
    }
  }, [showToast]);

  // Routines CRUD
  const addRoutine = useCallback((date: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const item: RoutineItem = {
      id: generateId('rt'),
      date,
      name: trimmed,
      done: false,
    };
    setState((prev) => ({ ...prev, routines: [...prev.routines, item] }));
  }, []);

  const toggleRoutine = useCallback((id: string) => {
    if (state.settings.vibrateEnabled) triggerHaptic(10);
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) => (r.id === id ? { ...r, done: !r.done } : r)),
    }));
  }, [state.settings.vibrateEnabled]);

  const updateRoutine = useCallback((id: string, updates: Partial<Pick<RoutineItem, 'name' | 'date'>>) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    }));
    showToast('Routine updated.');
  }, [showToast]);

  const deleteRoutine = useCallback((id: string) => {
    let removed: RoutineItem | undefined;
    setState((prev) => {
      removed = prev.routines.find((r) => r.id === id);
      return { ...prev, routines: prev.routines.filter((r) => r.id !== id) };
    });
    if (removed) {
      const copy = removed;
      showToast('Routine removed.', 'Undo', () => {
        setState((prev) => ({ ...prev, routines: [...prev.routines, copy] }));
      });
    }
  }, [showToast]);

  // Chapters CRUD
  const toggleChapter = useCallback((id: string) => {
    if (state.settings.vibrateEnabled) triggerHaptic(10);
    setState((prev) => ({
      ...prev,
      chapters: prev.chapters.map((c) => (c.id === id ? { ...c, done: !c.done } : c)),
    }));
  }, [state.settings.vibrateEnabled]);

  const saveChapter = useCallback((chapter: Omit<Chapter, 'id'>, existingId?: string) => {
    if (existingId) {
      setState((prev) => ({
        ...prev,
        chapters: prev.chapters.map((c) => (c.id === existingId ? { ...c, ...chapter } : c)),
      }));
      showToast('Chapter updated.');
    } else {
      const newCh: Chapter = { ...chapter, id: generateId('ch') };
      setState((prev) => ({ ...prev, chapters: [...prev.chapters, newCh] }));
      showToast('Chapter added.');
    }
  }, [showToast]);

  const deleteChapter = useCallback((id: string) => {
    let removed: Chapter | undefined;
    setState((prev) => {
      removed = prev.chapters.find((c) => c.id === id);
      return { ...prev, chapters: prev.chapters.filter((c) => c.id !== id) };
    });
    if (removed) {
      const copy = removed;
      showToast('Chapter deleted.', 'Undo', () => {
        setState((prev) => ({ ...prev, chapters: [...prev.chapters, copy] }));
      });
    }
  }, [showToast]);

  // Subjects CRUD
  const addSubject = useCallback((name: string, color: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const exists = state.subjects.some((s) => s.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      showToast('A subject with that name already exists.');
      return;
    }
    const subject: Subject = { id: trimmed, name: trimmed, color };
    setState((prev) => ({ ...prev, subjects: [...prev.subjects, subject] }));
    showToast(`Added ${trimmed}.`);
  }, [state.subjects, showToast]);

  const updateSubject = useCallback((id: string, updates: Partial<Pick<Subject, 'name' | 'color'>>) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
  }, []);

  const deleteSubject = useCallback((id: string) => {
    setState((prev) => {
      if (prev.subjects.length <= 1) return prev;
      return { ...prev, subjects: prev.subjects.filter((s) => s.id !== id) };
    });
    showToast('Subject removed from selector.');
  }, [showToast]);

  // Weekly reviews
  const saveWeeklyReview = useCallback((weekKey: string, text: string) => {
    setState((prev) => ({
      ...prev,
      reviews: { ...prev.reviews, [weekKey]: text },
    }));
    showToast('Weekly review saved.');
  }, [showToast]);

  // Settings & backup
  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const markBackupComplete = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, lastBackupAt: new Date().toISOString() },
    }));
  }, []);

  const restoreFromState = useCallback((next: ExamRunState) => {
    setState(next);
    showToast('Backup restored.');
  }, [showToast]);

  const resetChapters = useCallback(() => {
    setState((prev) => ({
      ...prev,
      chapters: prev.chapters.map((c) => ({ ...c, done: c.midCovered })),
    }));
    showToast('Reset final-exam chapters (midterm baseline kept).');
  }, [showToast]);

  const resetAll = useCallback(() => {
    const fresh = createInitialState();
    fresh.settings.theme = state.settings.theme;
    fresh.settings.hasSeenWelcome = true;
    setState(fresh);
    showToast('All activity reset to defaults.');
  }, [state.settings.theme, showToast]);

  const getSubjectColor = useCallback((courseId: string): string => {
    return state.subjects.find((s) => s.id === courseId || s.name === courseId)?.color ?? '#64748B';
  }, [state.subjects]);

  const getSubjectName = useCallback((courseId: string): string => {
    return state.subjects.find((s) => s.id === courseId || s.name === courseId)?.name ?? courseId;
  }, [state.subjects]);

  return {
    state,
    toast,
    dismissToast,
    showToast,
    remainingMs,
    getSubjectColor,
    getSubjectName,
    startTimer,
    pauseTimer,
    stopTimer,
    addFiveMinutes,
    switchTimerMode,
    setTaskStatus,
    toggleTaskDone,
    addTask,
    updateTask,
    deleteTask,
    moveTask,
    addMistake,
    updateMistake,
    reviewMistake,
    deleteMistake,
    addNote,
    updateNote,
    deleteNote,
    addRoutine,
    toggleRoutine,
    updateRoutine,
    deleteRoutine,
    toggleChapter,
    saveChapter,
    deleteChapter,
    addSubject,
    updateSubject,
    deleteSubject,
    saveWeeklyReview,
    updateSettings,
    markBackupComplete,
    restoreFromState,
    resetChapters,
    resetAll,
  };
}

export type ExamStore = ReturnType<typeof useExamStore>;
