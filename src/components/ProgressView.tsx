import React from 'react';
import { Check, Pencil, Plus, SlidersHorizontal } from 'lucide-react';
import type { ExamStore } from '../store/useExamStore';
import type { ActiveSheet } from '../types';
import { ProgressRing } from './ProgressRing';

interface ProgressViewProps {
  store: ExamStore;
  onOpenSheet: (sheet: ActiveSheet) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({ store, onOpenSheet }) => {
  const { state } = store;

  const totalChapters = state.chapters.length;
  const doneChapters = state.chapters.filter((c) => c.done).length;
  const overallPct = totalChapters > 0 ? Math.round((doneChapters / totalChapters) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#13203B] dark:text-[#EDF0F7] lg:text-xl">
            Chapter progress
          </h1>
          <p className="mt-0.5 text-sm text-[#5C667A] dark:text-[#93A0B8]">
            Midterm-covered chapters start checked — track the rest cleanly
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenSheet({ type: 'customize-plan' })}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E4E7EE] bg-white px-3.5 text-xs font-semibold text-[#13203B] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#EDF0F7] dark:hover:bg-[#1A243B] whitespace-nowrap"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Subjects</span>
        </button>
      </div>

      {/* Summary Banner */}
      <section className="flex items-center gap-4 rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]">
        <ProgressRing percent={overallPct} size={80} strokeWidth={7} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold text-[#13203B] tabular-nums dark:text-[#EDF0F7]">
            {doneChapters} of {totalChapters} chapters ready
          </p>
          <p className="mt-0.5 text-xs text-[#5C667A] dark:text-[#93A0B8]">
            {totalChapters - doneChapters} remaining across your subjects
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenSheet({ type: 'edit-chapter', defaultCourseId: state.subjects[0]?.id })}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-[#E89B0C] px-3.5 text-xs font-bold text-[#13203B] hover:bg-[#D08500] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Chapter</span>
        </button>
      </section>

      {/* Course Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {state.subjects.map((subject) => {
          const list = state.chapters
            .filter((c) => c.courseId === subject.id)
            .sort((a, b) => a.number - b.number);
          if (list.length === 0) return null;
          const done = list.filter((c) => c.done).length;
          const pct = Math.round((done / list.length) * 100);

          return (
            <section
              key={subject.id}
              className="rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E]"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold" style={{ color: subject.color }}>
                  {subject.name}
                </h2>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-xs font-semibold text-[#5C667A] dark:text-[#93A0B8]">
                    {done}/{list.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenSheet({ type: 'edit-chapter', defaultCourseId: subject.id })}
                    aria-label={`Add chapter to ${subject.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5C667A] hover:bg-[#EFF2F6] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EFF2F6] dark:bg-[#1A243B]">
                <div
                  className="h-full rounded-full transition-[width] duration-500 ease-out"
                  style={{ width: `${pct}%`, backgroundColor: subject.color }}
                />
              </div>

              <ul className="mt-3 divide-y divide-[#E4E7EE] dark:divide-[#24304A]">
                {list.map((ch) => (
                  <li key={ch.id} className="flex items-center gap-2 py-1">
                    <button
                      type="button"
                      onClick={() => store.toggleChapter(ch.id)}
                      className="flex min-h-[44px] flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          ch.done
                            ? 'border-transparent text-white'
                            : 'border-[#C6CDD9] bg-transparent dark:border-[#3A4766]'
                        }`}
                        style={ch.done ? { backgroundColor: subject.color } : undefined}
                      >
                        {ch.done && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm leading-snug ${
                            ch.done
                              ? 'text-[#5C667A] line-through decoration-[#5C667A]/50 dark:text-[#93A0B8]'
                              : 'font-medium text-[#13203B] dark:text-[#EDF0F7]'
                          }`}
                        >
                          Ch {ch.number} · {ch.title}
                        </p>
                        {ch.midCovered && (
                          <p className="text-[11px] text-[#5C667A] dark:text-[#93A0B8]">
                            Midterm baseline
                          </p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSheet({ type: 'edit-chapter', chapter: ch })}
                      aria-label={`Edit chapter ${ch.title}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#5C667A] hover:bg-[#EFF2F6] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
};
