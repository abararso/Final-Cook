import React, { useEffect, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { SUBJECT_COLOR_PRESETS } from '../data/seed';
import type { ExamStore } from '../store/useExamStore';
import type { ActiveSheet, QuickAddKind, TaskStatus } from '../types';
import { formatHours, formatNiceDate, todayISO } from '../utils/dates';
import { BottomSheet } from './BottomSheet';

interface SheetManagerProps {
  sheet: ActiveSheet;
  onClose: () => void;
  store: ExamStore;
  selectedDate: string;
}

const fieldCls =
  'mt-1 min-h-[44px] w-full rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] px-3 text-sm text-[#13203B] placeholder:text-[#5C667A]/70 dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7] dark:placeholder:text-[#93A0B8]/70';

const labelCls = 'block text-xs font-medium text-[#5C667A] dark:text-[#93A0B8]';

export const SheetManager: React.FC<SheetManagerProps> = ({
  sheet,
  onClose,
  store,
  selectedDate,
}) => {
  const { state, getSubjectName } = store;

  // Quick add state
  const [qaKind, setQaKind] = useState<QuickAddKind>('task');
  const [qaCourse, setQaCourse] = useState<string>(state.subjects[0]?.id ?? 'Math');
  const [qaDate, setQaDate] = useState<string>(selectedDate);
  const [qaHours, setQaHours] = useState<string>('2');
  const [qaText, setQaText] = useState<string>('');

  // Edit task state
  const [etCourse, setEtCourse] = useState('');
  const [etDate, setEtDate] = useState('');
  const [etHours, setEtHours] = useState('2');
  const [etStatus, setEtStatus] = useState<TaskStatus>('todo');
  const [etText, setEtText] = useState('');

  // Pick date state
  const [pdDate, setPdDate] = useState('');

  // Edit mistake state
  const [emCourse, setEmCourse] = useState('');
  const [emNote, setEmNote] = useState('');
  const [emDue, setEmDue] = useState('');

  // Edit note state
  const [enCourse, setEnCourse] = useState('');
  const [enText, setEnText] = useState('');

  // Edit routine state
  const [erName, setErName] = useState('');
  const [erDate, setErDate] = useState('');

  // Edit chapter state
  const [ecCourse, setEcCourse] = useState('');
  const [ecNumber, setEcNumber] = useState('1');
  const [ecTitle, setEcTitle] = useState('');
  const [ecMid, setEcMid] = useState(false);
  const [ecDone, setEcDone] = useState(false);

  // Customize plan state
  const [newSubName, setNewSubName] = useState('');
  const [newSubColor, setNewSubColor] = useState(SUBJECT_COLOR_PRESETS[7]);

  useEffect(() => {
    if (sheet.type === 'quick-add') {
      setQaKind(sheet.initialKind ?? 'task');
      setQaDate(sheet.defaultDate ?? selectedDate);
      setQaCourse(sheet.defaultCourseId ?? state.subjects[0]?.id ?? 'Math');
      setQaHours('2');
      setQaText('');
    } else if (sheet.type === 'edit-task') {
      setEtCourse(sheet.task.courseId);
      setEtDate(sheet.task.date);
      setEtHours(String(sheet.task.hours));
      setEtStatus(sheet.task.status);
      setEtText(sheet.task.text);
    } else if (sheet.type === 'pick-date') {
      setPdDate(sheet.task.date >= todayISO() ? sheet.task.date : todayISO());
    } else if (sheet.type === 'edit-mistake') {
      setEmCourse(sheet.mistake.courseId);
      setEmNote(sheet.mistake.note);
      setEmDue(sheet.mistake.dueDate);
    } else if (sheet.type === 'edit-note') {
      setEnCourse(sheet.note.courseId);
      setEnText(sheet.note.text);
    } else if (sheet.type === 'edit-routine') {
      setErName(sheet.routine.name);
      setErDate(sheet.routine.date);
    } else if (sheet.type === 'edit-chapter') {
      if (sheet.chapter) {
        setEcCourse(sheet.chapter.courseId);
        setEcNumber(String(sheet.chapter.number));
        setEcTitle(sheet.chapter.title);
        setEcMid(sheet.chapter.midCovered);
        setEcDone(sheet.chapter.done);
      } else {
        const cid = sheet.defaultCourseId ?? state.subjects[0]?.id ?? 'Math';
        const existingNums = state.chapters
          .filter((c) => c.courseId === cid)
          .map((c) => c.number);
        const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;
        setEcCourse(cid);
        setEcNumber(String(nextNum));
        setEcTitle('');
        setEcMid(false);
        setEcDone(false);
      }
    }
  }, [sheet, selectedDate, state.subjects, state.chapters]);

  if (sheet.type === 'none') return null;

  // 1. QUICK ADD SHEET
  if (sheet.type === 'quick-add') {
    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const text = qaText.trim();
      if (!text) return;
      if (qaKind === 'task') {
        store.addTask({
          date: qaDate,
          courseId: qaCourse,
          hours: Math.max(0.5, Math.min(12, Number(qaHours) || 1)),
          text,
          status: 'todo',
        });
      } else if (qaKind === 'mistake') {
        store.addMistake(qaCourse, text);
      } else if (qaKind === 'note') {
        store.addNote(qaCourse, text);
      } else {
        store.addRoutine(qaDate, text);
      }
      onClose();
    };

    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Quick add"
        subtitle="Add directly to your offline study plan"
        footer={
          <button
            type="submit"
            form="quick-add-form"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#E89B0C] px-4 text-sm font-bold text-[#13203B] hover:bg-[#D08500] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>
              Add {qaKind}
            </span>
          </button>
        }
      >
        <form id="quick-add-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-[#EFF2F6] p-1 dark:bg-[#1A243B]">
            {(['task', 'mistake', 'note', 'routine'] as QuickAddKind[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setQaKind(k);
                  if (k === 'note' && !state.subjects.some((s) => s.id === qaCourse)) {
                    setQaCourse('General');
                  } else if (k !== 'note' && qaCourse === 'General') {
                    setQaCourse(state.subjects[0]?.id ?? 'Math');
                  }
                }}
                className={`min-h-[38px] rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                  qaKind === k
                    ? 'bg-white text-[#13203B] shadow-sm dark:bg-[#2A3B61] dark:text-white'
                    : 'text-[#5C667A] dark:text-[#93A0B8]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          {(qaKind === 'task' || qaKind === 'mistake' || qaKind === 'note') && (
            <label className={labelCls}>
              Subject
              <select
                value={qaCourse}
                onChange={(e) => setQaCourse(e.target.value)}
                className={fieldCls}
              >
                {qaKind === 'note' && <option value="General">General</option>}
                {state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {(qaKind === 'task' || qaKind === 'routine') && (
            <div className={`grid gap-3 ${qaKind === 'task' ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <label className={labelCls}>
                Date
                <input
                  type="date"
                  value={qaDate}
                  onChange={(e) => setQaDate(e.target.value)}
                  required
                  className={fieldCls}
                />
              </label>
              {qaKind === 'task' && (
                <label className={labelCls}>
                  Hours
                  <input
                    type="number"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={qaHours}
                    onChange={(e) => setQaHours(e.target.value)}
                    required
                    className={`${fieldCls} font-mono-num`}
                  />
                </label>
              )}
            </div>
          )}

          <label className={labelCls}>
            {qaKind === 'task'
              ? 'Task details'
              : qaKind === 'mistake'
                ? 'What went wrong?'
                : qaKind === 'note'
                  ? 'Note content'
                  : 'Routine item'}
            {qaKind === 'routine' ? (
              <input
                type="text"
                value={qaText}
                onChange={(e) => setQaText(e.target.value)}
                placeholder="Evening walk, lab report prep…"
                autoFocus
                required
                className={fieldCls}
              />
            ) : (
              <textarea
                rows={3}
                value={qaText}
                onChange={(e) => setQaText(e.target.value)}
                placeholder={
                  qaKind === 'task'
                    ? 'Ch4: practice problems and corrections…'
                    : qaKind === 'mistake'
                      ? 'Topic and mistake to redo tomorrow…'
                      : 'Key formula, reminder, or hint…'
                }
                autoFocus
                required
                className="mt-1 w-full resize-none rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] p-3 text-sm text-[#13203B] placeholder:text-[#5C667A]/70 dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
              />
            )}
          </label>
        </form>
      </BottomSheet>
    );
  }

  // 2. EDIT TASK SHEET
  if (sheet.type === 'edit-task') {
    const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      if (!etText.trim()) return;
      store.updateTask(sheet.task.id, {
        courseId: etCourse,
        date: etDate,
        hours: Math.max(0.5, Math.min(12, Number(etHours) || 1)),
        status: etStatus,
        text: etText.trim(),
      });
      onClose();
    };

    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Edit task"
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                store.deleteTask(sheet.task.id);
                onClose();
              }}
              aria-label="Delete task"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="submit"
              form="edit-task-form"
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E89B0C] px-4 text-sm font-bold text-[#13203B] hover:bg-[#D08500]"
            >
              <Check className="h-4 w-4" />
              <span>Save changes</span>
            </button>
          </div>
        }
      >
        <form id="edit-task-form" onSubmit={handleSave} className="space-y-4">
          <label className={labelCls}>
            Subject
            <select value={etCourse} onChange={(e) => setEtCourse(e.target.value)} className={fieldCls}>
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Date
              <input type="date" value={etDate} onChange={(e) => setEtDate(e.target.value)} required className={fieldCls} />
            </label>
            <label className={labelCls}>
              Hours
              <input
                type="number"
                min={0.5}
                max={12}
                step={0.5}
                value={etHours}
                onChange={(e) => setEtHours(e.target.value)}
                required
                className={`${fieldCls} font-mono-num`}
              />
            </label>
          </div>
          <label className={labelCls}>
            Status
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {(['todo', 'partial', 'done'] as TaskStatus[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setEtStatus(st)}
                  className={`min-h-[40px] rounded-xl border text-xs font-semibold transition-colors ${
                    etStatus === st
                      ? 'border-[#13203B] bg-[#13203B] text-white dark:border-[#F2A900] dark:bg-[#F2A900] dark:text-[#13203B]'
                      : 'border-[#E4E7EE] bg-white text-[#5C667A] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#93A0B8]'
                  }`}
                >
                  {st === 'todo' ? 'To do' : st === 'partial' ? 'Low energy' : 'Done'}
                </button>
              ))}
            </div>
          </label>
          <label className={labelCls}>
            Description
            <textarea
              rows={3}
              value={etText}
              onChange={(e) => setEtText(e.target.value)}
              required
              className="mt-1 w-full resize-none rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] p-3 text-sm text-[#13203B] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
            />
          </label>
        </form>
      </BottomSheet>
    );
  }

  // 3. PICK DATE SHEET
  if (sheet.type === 'pick-date') {
    const existingTasks = state.tasks.filter((t) => t.date === pdDate && t.id !== sheet.task.id);
    const loadHours = existingTasks.reduce((s, t) => s + t.hours, 0);
    const dayCourse = existingTasks[0]?.courseId;

    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Reschedule task"
        subtitle={sheet.task.text}
        footer={
          <button
            type="button"
            onClick={() => {
              if (!pdDate) return;
              store.moveTask(sheet.task.id, pdDate);
              onClose();
            }}
            className="min-h-[48px] w-full rounded-xl bg-[#E89B0C] px-4 text-sm font-bold text-[#13203B] hover:bg-[#D08500]"
          >
            Move to {pdDate ? formatNiceDate(pdDate) : 'selected date'}
          </button>
        }
      >
        <div className="space-y-3">
          <label className={labelCls}>
            Pick a new date
            <input
              type="date"
              value={pdDate}
              onChange={(e) => setPdDate(e.target.value)}
              className={fieldCls}
            />
          </label>
          {pdDate && (
            <div className="rounded-xl bg-[#F6F7FA] p-3 text-xs text-[#5C667A] dark:bg-[#1A243B] dark:text-[#93A0B8]">
              <p className="font-medium text-[#13203B] dark:text-[#EDF0F7]">
                {formatNiceDate(pdDate)} · {formatHours(loadHours)} already planned
              </p>
              {dayCourse && dayCourse !== sheet.task.courseId && (
                <p className="mt-1">
                  Note: this is primarily a {getSubjectName(dayCourse)} day.
                </p>
              )}
              {loadHours + sheet.task.hours > 6 && (
                <p className="mt-1 font-semibold text-amber-700 dark:text-[#F2A900]">
                  Total load would be {formatHours(loadHours + sheet.task.hours)} (heavy day).
                </p>
              )}
            </div>
          )}
        </div>
      </BottomSheet>
    );
  }

  // 4. EDIT MISTAKE SHEET
  if (sheet.type === 'edit-mistake') {
    const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      if (!emNote.trim()) return;
      store.updateMistake(sheet.mistake.id, {
        courseId: emCourse,
        note: emNote.trim(),
        dueDate: emDue,
        stage: emDue ? Math.min(2, sheet.mistake.stage) : 3,
      });
      onClose();
    };
    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Edit mistake"
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                store.deleteMistake(sheet.mistake.id);
                onClose();
              }}
              aria-label="Delete mistake"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="submit"
              form="edit-mistake-form"
              className="min-h-[48px] flex-1 rounded-xl bg-[#E89B0C] px-4 text-sm font-bold text-[#13203B] hover:bg-[#D08500]"
            >
              Save changes
            </button>
          </div>
        }
      >
        <form id="edit-mistake-form" onSubmit={handleSave} className="space-y-4">
          <label className={labelCls}>
            Subject
            <select value={emCourse} onChange={(e) => setEmCourse(e.target.value)} className={fieldCls}>
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Next review date (leave blank to clear)
            <input type="date" value={emDue} onChange={(e) => setEmDue(e.target.value)} className={fieldCls} />
          </label>
          <label className={labelCls}>
            Mistake description
            <textarea
              rows={3}
              value={emNote}
              onChange={(e) => setEmNote(e.target.value)}
              required
              className="mt-1 w-full resize-none rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] p-3 text-sm text-[#13203B] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
            />
          </label>
        </form>
      </BottomSheet>
    );
  }

  // 5. EDIT NOTE SHEET
  if (sheet.type === 'edit-note') {
    const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      if (!enText.trim()) return;
      store.updateNote(sheet.note.id, { courseId: enCourse, text: enText.trim() });
      onClose();
    };
    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Edit note"
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                store.deleteNote(sheet.note.id);
                onClose();
              }}
              aria-label="Delete note"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="submit"
              form="edit-note-form"
              className="min-h-[48px] flex-1 rounded-xl bg-[#E89B0C] px-4 text-sm font-bold text-[#13203B] hover:bg-[#D08500]"
            >
              Save note
            </button>
          </div>
        }
      >
        <form id="edit-note-form" onSubmit={handleSave} className="space-y-4">
          <label className={labelCls}>
            Subject
            <select value={enCourse} onChange={(e) => setEnCourse(e.target.value)} className={fieldCls}>
              <option value="General">General</option>
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Note
            <textarea
              rows={5}
              value={enText}
              onChange={(e) => setEnText(e.target.value)}
              required
              className="mt-1 w-full resize-none rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] p-3 text-sm text-[#13203B] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
            />
          </label>
        </form>
      </BottomSheet>
    );
  }

  // 6. EDIT ROUTINE SHEET
  if (sheet.type === 'edit-routine') {
    const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      if (!erName.trim()) return;
      store.updateRoutine(sheet.routine.id, { name: erName.trim(), date: erDate });
      onClose();
    };
    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Edit routine item"
        footer={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                store.deleteRoutine(sheet.routine.id);
                onClose();
              }}
              aria-label="Delete routine"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="submit"
              form="edit-routine-form"
              className="min-h-[48px] flex-1 rounded-xl bg-[#E89B0C] px-4 text-sm font-bold text-[#13203B] hover:bg-[#D08500]"
            >
              Save
            </button>
          </div>
        }
      >
        <form id="edit-routine-form" onSubmit={handleSave} className="space-y-4">
          <label className={labelCls}>
            Name
            <input type="text" value={erName} onChange={(e) => setErName(e.target.value)} required className={fieldCls} />
          </label>
          <label className={labelCls}>
            Date
            <input type="date" value={erDate} onChange={(e) => setErDate(e.target.value)} required className={fieldCls} />
          </label>
        </form>
      </BottomSheet>
    );
  }

  // 7. EDIT / ADD CHAPTER SHEET
  if (sheet.type === 'edit-chapter') {
    const isEdit = Boolean(sheet.chapter);
    const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      if (!ecTitle.trim()) return;
      store.saveChapter(
        {
          courseId: ecCourse,
          number: Math.max(1, Number(ecNumber) || 1),
          title: ecTitle.trim(),
          midCovered: ecMid,
          done: ecDone,
        },
        sheet.chapter?.id
      );
      onClose();
    };
    return (
      <BottomSheet
        open
        onClose={onClose}
        title={isEdit ? 'Edit chapter' : 'Add chapter'}
        footer={
          <div className="flex items-center gap-2">
            {isEdit && sheet.chapter && (
              <button
                type="button"
                onClick={() => {
                  store.deleteChapter(sheet.chapter!.id);
                  onClose();
                }}
                aria-label="Delete chapter"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              form="edit-chapter-form"
              className="min-h-[48px] flex-1 rounded-xl bg-[#E89B0C] px-4 text-sm font-bold text-[#13203B] hover:bg-[#D08500]"
            >
              {isEdit ? 'Save chapter' : 'Add chapter'}
            </button>
          </div>
        }
      >
        <form id="edit-chapter-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <label className={`${labelCls} col-span-2`}>
              Subject
              <select value={ecCourse} onChange={(e) => setEcCourse(e.target.value)} className={fieldCls}>
                {state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              Number
              <input
                type="number"
                min={1}
                value={ecNumber}
                onChange={(e) => setEcNumber(e.target.value)}
                required
                className={`${fieldCls} font-mono-num`}
              />
            </label>
          </div>
          <label className={labelCls}>
            Title
            <input
              type="text"
              value={ecTitle}
              onChange={(e) => setEcTitle(e.target.value)}
              placeholder="e.g. Vector calculus"
              required
              className={fieldCls}
            />
          </label>
          <div className="flex flex-col gap-2">
            <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-[#13203B] dark:text-[#EDF0F7]">
              <input
                type="checkbox"
                checked={ecMid}
                onChange={(e) => setEcMid(e.target.checked)}
                className="h-4 w-4 rounded accent-[#E89B0C]"
              />
              <span>Covered on midterm baseline</span>
            </label>
            <label className="flex min-h-[40px] items-center gap-2.5 text-sm text-[#13203B] dark:text-[#EDF0F7]">
              <input
                type="checkbox"
                checked={ecDone}
                onChange={(e) => setEcDone(e.target.checked)}
                className="h-4 w-4 rounded accent-[#E89B0C]"
              />
              <span>Marked as completed</span>
            </label>
          </div>
        </form>
      </BottomSheet>
    );
  }

  // 8. CUSTOMIZE PLAN (EXAM DATE & SUBJECTS)
  if (sheet.type === 'customize-plan') {
    const handleAddSubject = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newSubName.trim()) return;
      store.addSubject(newSubName, newSubColor);
      setNewSubName('');
    };

    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Customize plan"
        subtitle="Update your finals date and subject list"
        footer={
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] w-full rounded-xl bg-[#13203B] px-4 text-sm font-bold text-white hover:bg-[#1F3664] dark:bg-[#F2A900] dark:text-[#13203B]"
          >
            Done
          </button>
        }
      >
        <div className="space-y-5">
          <label className={labelCls}>
            Final exams start date
            <input
              type="date"
              value={state.settings.examDate}
              onChange={(e) => {
                if (e.target.value) store.updateSettings({ examDate: e.target.value });
              }}
              className={fieldCls}
            />
          </label>

          <div>
            <p className={labelCls}>Subjects</p>
            <ul className="mt-2 divide-y divide-[#E4E7EE] dark:divide-[#24304A]">
              {state.subjects.map((sub) => (
                <li key={sub.id} className="flex items-center gap-2.5 py-2">
                  <input
                    type="color"
                    value={sub.color}
                    onChange={(e) => store.updateSubject(sub.id, { color: e.target.value })}
                    aria-label={`Color for ${sub.name}`}
                    className="h-9 w-9 shrink-0 cursor-pointer rounded-lg border border-[#E4E7EE] bg-transparent p-0.5 dark:border-[#24304A]"
                  />
                  <input
                    type="text"
                    value={sub.name}
                    onChange={(e) => store.updateSubject(sub.id, { name: e.target.value })}
                    aria-label={`Name for ${sub.name}`}
                    className="min-h-[40px] flex-1 rounded-lg border border-transparent bg-[#F6F7FA] px-2.5 text-sm font-medium text-[#13203B] focus:border-[#E89B0C] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
                  />
                  <button
                    type="button"
                    onClick={() => store.deleteSubject(sub.id)}
                    disabled={state.subjects.length <= 1}
                    aria-label={`Delete ${sub.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#5C667A] hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 dark:text-[#93A0B8] dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <form onSubmit={handleAddSubject} className="space-y-2.5 rounded-xl bg-[#F6F7FA] p-3.5 dark:bg-[#1A243B]">
            <p className="text-xs font-semibold text-[#13203B] dark:text-[#EDF0F7]">
              Add a new subject
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                placeholder="e.g. Signals & Systems"
                className="min-h-[42px] flex-1 rounded-xl border border-[#E4E7EE] bg-white px-3 text-sm text-[#13203B] dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#EDF0F7]"
              />
              <button
                type="submit"
                className="min-h-[42px] shrink-0 rounded-xl bg-[#E89B0C] px-4 text-xs font-bold text-[#13203B] hover:bg-[#D08500]"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUBJECT_COLOR_PRESETS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setNewSubColor(hex)}
                  aria-label={`Pick color ${hex}`}
                  className={`h-7 w-7 rounded-full transition-transform ${
                    newSubColor === hex ? 'scale-110 ring-2 ring-[#13203B] ring-offset-2 dark:ring-white dark:ring-offset-[#1A243B]' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </form>
        </div>
      </BottomSheet>
    );
  }

  // 9. IOS INSTALL GUIDE
  return (
    <BottomSheet
      open
      onClose={onClose}
      title="Install on iPhone or iPad"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] w-full rounded-xl bg-[#13203B] px-4 text-sm font-bold text-white dark:bg-[#F2A900] dark:text-[#13203B]"
        >
          Got it
        </button>
      }
    >
      <ol className="space-y-3 text-sm leading-relaxed text-[#13203B] dark:text-[#EDF0F7]">
        <li>1. Open Exam Run in Safari.</li>
        <li>2. Tap the <strong>Share</strong> button in the toolbar.</li>
        <li>3. Scroll down and select <strong>Add to Home Screen</strong>.</li>
        <li>4. Launch Exam Run from your home screen for full-screen offline use.</li>
      </ol>
    </BottomSheet>
  );
};
