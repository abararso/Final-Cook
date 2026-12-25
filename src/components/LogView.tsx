import React, { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { ExamStore } from '../store/useExamStore';
import type { ActiveSheet } from '../types';
import { formatNiceDate, todayISO } from '../utils/dates';

interface LogViewProps {
  store: ExamStore;
  onOpenSheet: (sheet: ActiveSheet) => void;
}

type LogTab = 'mistakes' | 'notes';

export const LogView: React.FC<LogViewProps> = ({ store, onOpenSheet }) => {
  const { state, getSubjectColor, getSubjectName } = store;
  const [subTab, setSubTab] = useState<LogTab>('mistakes');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  // Quick inline forms
  const [mistakeCourse, setMistakeCourse] = useState(state.subjects[0]?.id ?? 'Math');
  const [mistakeText, setMistakeText] = useState('');
  const [noteCourse, setNoteCourse] = useState('General');
  const [noteText, setNoteText] = useState('');

  const today = todayISO();

  const filteredMistakes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...state.mistakes]
      .filter((m) => {
        if (courseFilter !== 'all' && m.courseId !== courseFilter) return false;
        if (!q) return true;
        return `${getSubjectName(m.courseId)} ${m.note}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        // Due items first, then active, then cleared
        const aCleared = !a.dueDate ? 1 : 0;
        const bCleared = !b.dueDate ? 1 : 0;
        if (aCleared !== bCleared) return aCleared - bCleared;
        return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
      });
  }, [state.mistakes, courseFilter, query, getSubjectName]);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.notes.filter((n) => {
      if (courseFilter !== 'all' && n.courseId !== courseFilter) return false;
      if (!q) return true;
      return `${n.courseId} ${n.text}`.toLowerCase().includes(q);
    });
  }, [state.notes, courseFilter, query]);

  const dueCount = state.mistakes.filter((m) => m.dueDate && m.dueDate <= today).length;

  const handleAddMistake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mistakeText.trim()) return;
    store.addMistake(mistakeCourse, mistakeText);
    setMistakeText('');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    store.addNote(noteCourse, noteText);
    setNoteText('');
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#13203B] dark:text-[#EDF0F7] lg:text-xl">
          Mistakes and notes
        </h1>
        <p className="mt-0.5 text-sm text-[#5C667A] dark:text-[#93A0B8]">
          {dueCount > 0 ? `${dueCount} mistakes due for review today` : 'Log weak spots and study takeaways'}
        </p>
      </div>

      {/* Sub-tab switch + search */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-xl bg-[#EFF2F6] p-1 dark:bg-[#131B2E]">
          <button
            type="button"
            onClick={() => setSubTab('mistakes')}
            className={`min-h-[38px] flex-1 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:flex-none ${
              subTab === 'mistakes'
                ? 'bg-white text-[#13203B] shadow-sm dark:bg-[#1F2D4A] dark:text-white'
                : 'text-[#5C667A] hover:text-[#13203B] dark:text-[#93A0B8] dark:hover:text-white'
            }`}
          >
            Mistakes ({state.mistakes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('notes')}
            className={`min-h-[38px] flex-1 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:flex-none ${
              subTab === 'notes'
                ? 'bg-white text-[#13203B] shadow-sm dark:bg-[#1F2D4A] dark:text-white'
                : 'text-[#5C667A] hover:text-[#13203B] dark:text-[#93A0B8] dark:hover:text-white'
            }`}
          >
            Notes ({state.notes.length})
          </button>
        </div>

        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C667A] dark:text-[#93A0B8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={subTab === 'mistakes' ? 'Search mistakes…' : 'Search notes…'}
              aria-label="Search log"
              className="min-h-[44px] w-full rounded-xl border border-[#E4E7EE] bg-white pl-9 pr-3 text-sm text-[#13203B] placeholder:text-[#5C667A]/70 dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#EDF0F7] dark:placeholder:text-[#93A0B8]/70"
            />
          </div>
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter by subject"
            className="min-h-[44px] rounded-xl border border-[#E4E7EE] bg-white px-2.5 text-sm text-[#13203B] dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#EDF0F7]"
          >
            <option value="all">All</option>
            {subTab === 'notes' && <option value="General">General</option>}
            {state.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {subTab === 'mistakes' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          <form
            onSubmit={handleAddMistake}
            className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E] lg:col-span-5"
          >
            <h2 className="font-display text-sm font-bold text-[#13203B] dark:text-[#EDF0F7]">
              Log a mistake
            </h2>
            <p className="mt-0.5 text-xs text-[#5C667A] dark:text-[#93A0B8]">
              Automatically scheduled for review in 1, 3, and 7 days
            </p>
            <select
              value={mistakeCourse}
              onChange={(e) => setMistakeCourse(e.target.value)}
              aria-label="Subject for mistake"
              className="mt-3 min-h-[44px] w-full rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] px-3 text-sm text-[#13203B] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
            >
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <textarea
              value={mistakeText}
              onChange={(e) => setMistakeText(e.target.value)}
              rows={3}
              placeholder="Topic and what went wrong…"
              className="mt-2.5 w-full resize-none rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] p-3 text-sm text-[#13203B] placeholder:text-[#5C667A]/70 dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7] dark:placeholder:text-[#93A0B8]/70"
            />
            <button
              type="submit"
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#E89B0C] px-4 text-sm font-bold text-[#13203B] transition-colors hover:bg-[#D08500]"
            >
              <Plus className="h-4 w-4" />
              <span>Add mistake</span>
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {filteredMistakes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D3D8E3] bg-white/70 p-8 text-center dark:border-[#24304A] dark:bg-[#131B2E]/60">
                <p className="text-sm font-medium text-[#13203B] dark:text-[#EDF0F7]">
                  No mistakes logged yet
                </p>
                <p className="mt-1 text-xs text-[#5C667A] dark:text-[#93A0B8]">
                  Record tricky problems here so they resurface right before exams.
                </p>
              </div>
            ) : (
              filteredMistakes.map((m) => {
                const isDue = Boolean(m.dueDate && m.dueDate <= today);
                const isCleared = !m.dueDate;
                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E] ${
                      isCleared ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs">
                          <span className="font-semibold" style={{ color: getSubjectColor(m.courseId) }}>
                            {getSubjectName(m.courseId)}
                          </span>
                          <span className="text-[#5C667A] dark:text-[#93A0B8]" aria-hidden="true">·</span>
                          <span
                            className={
                              isDue
                                ? 'font-semibold text-[#C98100] dark:text-[#F2A900]'
                                : 'text-[#5C667A] dark:text-[#93A0B8]'
                            }
                          >
                            {isCleared
                              ? 'Cleared'
                              : isDue
                                ? 'Due today'
                                : `Review ${formatNiceDate(m.dueDate)}`}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#13203B] dark:text-[#EDF0F7]">
                          {m.note}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenSheet({ type: 'edit-mistake', mistake: m })}
                          aria-label="Edit mistake"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5C667A] hover:bg-[#EFF2F6] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => store.deleteMistake(m.id)}
                          aria-label="Delete mistake"
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5C667A] hover:bg-rose-50 hover:text-rose-600 dark:text-[#93A0B8] dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {!isCleared && (
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-xs text-[#5C667A] dark:text-[#93A0B8]">
                          Step {Math.min(3, m.stage + 1)} of 3
                        </span>
                        <button
                          type="button"
                          onClick={() => store.reviewMistake(m.id)}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                            isDue
                              ? 'bg-[#E89B0C] text-[#13203B] hover:bg-[#D08500]'
                              : 'border border-[#E4E7EE] text-[#13203B] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:text-[#EDF0F7] dark:hover:bg-[#1A243B]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Mark reviewed</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          <form
            onSubmit={handleAddNote}
            className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E] lg:col-span-5"
          >
            <h2 className="font-display text-sm font-bold text-[#13203B] dark:text-[#EDF0F7]">
              Add a note
            </h2>
            <p className="mt-0.5 text-xs text-[#5C667A] dark:text-[#93A0B8]">
              Formulas, quick reminders, or exam tips
            </p>
            <select
              value={noteCourse}
              onChange={(e) => setNoteCourse(e.target.value)}
              aria-label="Subject for note"
              className="mt-3 min-h-[44px] w-full rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] px-3 text-sm text-[#13203B] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]"
            >
              <option value="General">General</option>
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              rows={3}
              placeholder="Write your note…"
              className="mt-2.5 w-full resize-none rounded-xl border border-[#E4E7EE] bg-[#F6F7FA] p-3 text-sm text-[#13203B] placeholder:text-[#5C667A]/70 dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7] dark:placeholder:text-[#93A0B8]/70"
            />
            <button
              type="submit"
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#13203B] px-4 text-sm font-bold text-white transition-colors hover:bg-[#1F3664] dark:bg-[#F2A900] dark:text-[#13203B]"
            >
              <Plus className="h-4 w-4" />
              <span>Save note</span>
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {filteredNotes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D3D8E3] bg-white/70 p-8 text-center dark:border-[#24304A] dark:bg-[#131B2E]/60">
                <p className="text-sm font-medium text-[#13203B] dark:text-[#EDF0F7]">
                  No notes found
                </p>
                <p className="mt-1 text-xs text-[#5C667A] dark:text-[#93A0B8]">
                  Save key formulas or exam hints to search them anytime offline.
                </p>
              </div>
            ) : (
              filteredNotes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs">
                        <span
                          className="font-semibold"
                          style={{
                            color: n.courseId === 'General' ? '#5C667A' : getSubjectColor(n.courseId),
                          }}
                        >
                          {n.courseId === 'General' ? 'General' : getSubjectName(n.courseId)}
                        </span>
                        <span className="text-[#5C667A] dark:text-[#93A0B8]" aria-hidden="true">·</span>
                        <span className="text-[#5C667A] dark:text-[#93A0B8]">
                          {formatNiceDate(n.updatedAt.slice(0, 10))}
                        </span>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#13203B] dark:text-[#EDF0F7]">
                        {n.text}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenSheet({ type: 'edit-note', note: n })}
                        aria-label="Edit note"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5C667A] hover:bg-[#EFF2F6] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteNote(n.id)}
                        aria-label="Delete note"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5C667A] hover:bg-rose-50 hover:text-rose-600 dark:text-[#93A0B8] dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
