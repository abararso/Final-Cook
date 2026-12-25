import { createInitialState } from '../data/seed';
import type { ExamRunState, StudyTask } from '../types';
import { todayISO } from '../utils/dates';

export function downloadBackupFile(state: ExamRunState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `exam-run-backup-${todayISO()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseAndValidateBackup(raw: string): { ok: true; state: ExamRunState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Backup must be a valid JSON object.' };
    }
    if (!Array.isArray(parsed.tasks)) {
      return { ok: false, error: 'Backup is missing a valid tasks list.' };
    }

    const base = createInitialState();

    // Support both v2 backups and legacy v1 backups cleanly
    if (parsed.version === 2 && Array.isArray(parsed.subjects) && Array.isArray(parsed.chapters)) {
      return {
        ok: true,
        state: {
          ...base,
          ...parsed,
          version: 2,
          timer: { ...base.timer, ...(parsed.timer || {}) },
          settings: { ...base.settings, ...(parsed.settings || {}) },
        },
      };
    }

    // Legacy v1 conversion
    const legacyTasks: StudyTask[] = parsed.tasks.map((t: Record<string, unknown>, idx: number) => ({
      id: String(t.id ?? `legacy-${idx}`),
      date: String(t.date ?? todayISO()),
      courseId: String(t.course ?? t.courseId ?? 'Math'),
      hours: Number(t.hours) || 2,
      text: String(t.text ?? ''),
      status: t.st === 'done' || t.status === 'done' ? 'done' : t.st === 'partial' || t.status === 'partial' ? 'partial' : 'todo',
      phase: String(t.date ?? '') >= '2027-01-18' ? 2 : 1,
    }));

    const legacyMistakes = Array.isArray(parsed.mist)
      ? parsed.mist.map((m: Record<string, unknown>) => ({
          id: String(m.id ?? Math.random()),
          courseId: String(m.course ?? 'Math'),
          note: String(m.note ?? ''),
          createdAt: todayISO(),
          stage: Number(m.stage) || 0,
          dueDate: String(m.due ?? ''),
        }))
      : [];

    const legacyNotes = Array.isArray(parsed.notes)
      ? parsed.notes.map((n: Record<string, unknown>) => ({
          id: String(n.id ?? Math.random()),
          courseId: String(n.course ?? 'General'),
          text: String(n.text ?? ''),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }))
      : [];

    const legacyRoutines = Array.isArray(parsed.rout)
      ? parsed.rout.map((r: Record<string, unknown>, idx: number) => ({
          id: `rt-${idx}-${Date.now()}`,
          date: String(r.date ?? todayISO()),
          name: String(r.name ?? ''),
          done: Boolean(r.done),
        }))
      : [];

    const legacySessions = Array.isArray(parsed.rounds)
      ? parsed.rounds.map((d: string, idx: number) => ({
          id: `sess-${idx}-${Date.now()}`,
          date: String(d),
          courseId: 'Math',
          minutes: Array.isArray(parsed.len) ? Number(parsed.len[0]) || 25 : 25,
          completedAt: `${d}T12:00:00.000Z`,
        }))
      : [];

    const legacyChapters = base.chapters.map((ch) => {
      const flipped = Boolean(parsed.ch && parsed.ch[`${ch.courseId}${ch.number}`]);
      return { ...ch, done: ch.midCovered ? !flipped : flipped };
    });

    return {
      ok: true,
      state: {
        ...base,
        tasks: legacyTasks,
        chapters: legacyChapters,
        mistakes: legacyMistakes,
        notes: legacyNotes,
        routines: legacyRoutines,
        sessions: legacySessions,
        reviews: parsed.review && typeof parsed.review === 'object' ? parsed.review : {},
        settings: {
          ...base.settings,
          focusMin: Array.isArray(parsed.len) ? Number(parsed.len[0]) || 25 : 25,
          shortBreakMin: Array.isArray(parsed.len) ? Number(parsed.len[1]) || 5 : 5,
        },
      },
    };
  } catch {
    return { ok: false, error: 'Could not read that file. Make sure it is a valid Exam Run JSON backup.' };
  }
}
