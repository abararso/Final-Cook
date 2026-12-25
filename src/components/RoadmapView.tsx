import React, { useMemo, useState } from 'react';
import { Check, Pencil, Plus } from 'lucide-react';
import type { ExamStore } from '../store/useExamStore';
import type { ActiveSheet, StudyTask } from '../types';
import { formatHours, formatNiceDate, todayISO } from '../utils/dates';

interface RoadmapViewProps {
  store: ExamStore;
  onJumpToDate: (date: string) => void;
  onOpenSheet: (sheet: ActiveSheet) => void;
}

type StatusFilter = 'all' | 'pending' | 'done';

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  store,
  onJumpToDate,
  onOpenSheet,
}) => {
  const { state, getSubjectColor, getSubjectName } = store;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const today = todayISO();

  const filteredTasks = useMemo(() => {
    return [...state.tasks]
      .filter((t) => {
        if (statusFilter === 'pending' && t.status === 'done') return false;
        if (statusFilter === 'done' && t.status !== 'done') return false;
        if (courseFilter !== 'all' && t.courseId !== courseFilter) return false;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [state.tasks, statusFilter, courseFilter]);

  const phase1 = filteredTasks.filter((t) => t.phase === 1);
  const phase2 = filteredTasks.filter((t) => t.phase === 2);

  const totalHours = filteredTasks.reduce((sum, t) => sum + t.hours, 0);
  const completedHours = filteredTasks
    .filter((t) => t.status === 'done')
    .reduce((sum, t) => sum + t.hours, 0);

  const renderPhase = (title: string, subtitle: string, list: StudyTask[]) => {
    if (list.length === 0) return null;
    return (
      <section className="overflow-hidden rounded-2xl border border-[#E4E7EE] bg-white dark:border-[#24304A] dark:bg-[#131B2E]">
        <div className="border-b border-[#E4E7EE] bg-[#F6F7FA]/70 px-4 py-3 dark:border-[#24304A] dark:bg-[#1A243B]/60">
          <h2 className="font-display text-sm font-bold text-[#13203B] dark:text-[#EDF0F7]">
            {title}
          </h2>
          <p className="text-xs text-[#5C667A] tabular-nums dark:text-[#93A0B8]">
            {subtitle} · {list.length} tasks
          </p>
        </div>
        <div className="divide-y divide-[#E4E7EE] dark:divide-[#24304A]">
          {list.map((task) => {
            const isToday = task.date === today;
            const isDone = task.status === 'done';
            return (
              <div
                key={task.id}
                className={`flex items-start gap-3 px-4 py-3 transition-colors ${
                  isToday ? 'bg-[#E89B0C]/10 dark:bg-[#F2A900]/10' : ''
                } ${isDone ? 'opacity-65' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => store.toggleTaskDone(task.id)}
                  aria-label={isDone ? 'Mark pending' : 'Mark done'}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    isDone
                      ? 'border-[#E89B0C] bg-[#E89B0C] text-[#13203B]'
                      : 'border-[#C6CDD9] bg-transparent hover:border-[#E89B0C] dark:border-[#3A4766]'
                  }`}
                >
                  {isDone && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
                </button>

                <button
                  type="button"
                  onClick={() => onJumpToDate(task.date)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className="font-mono-num font-semibold text-[#13203B] dark:text-[#EDF0F7]">
                      {formatNiceDate(task.date)}
                    </span>
                    {isToday && (
                      <>
                        <span className="text-[#5C667A]" aria-hidden="true">·</span>
                        <span className="font-semibold text-[#C98100] dark:text-[#F2A900]">Today</span>
                      </>
                    )}
                    <span className="text-[#5C667A] dark:text-[#93A0B8]" aria-hidden="true">·</span>
                    <span className="font-semibold" style={{ color: getSubjectColor(task.courseId) }}>
                      {getSubjectName(task.courseId)}
                    </span>
                    <span className="text-[#5C667A] dark:text-[#93A0B8]" aria-hidden="true">·</span>
                    <span className="font-mono-num text-[#5C667A] dark:text-[#93A0B8]">
                      {formatHours(task.hours)}
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-sm leading-snug text-[#13203B] dark:text-[#EDF0F7] ${
                      isDone ? 'line-through decoration-[#5C667A]/60' : ''
                    }`}
                  >
                    {task.text}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenSheet({ type: 'edit-task', task })}
                  aria-label="Edit task"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#5C667A] transition-colors hover:bg-[#EFF2F6] hover:text-[#13203B] dark:text-[#93A0B8] dark:hover:bg-[#1A243B] dark:hover:text-[#EDF0F7]"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header & Stats */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#13203B] dark:text-[#EDF0F7] lg:text-xl">
            Roadmap
          </h1>
          <p className="mt-0.5 text-sm text-[#5C667A] tabular-nums dark:text-[#93A0B8]">
            {formatHours(completedHours)} of {formatHours(totalHours)} done · Tap any row to open that day
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenSheet({ type: 'quick-add', initialKind: 'task', defaultDate: today })}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#E89B0C] px-4 text-xs font-bold text-[#13203B] transition-colors hover:bg-[#D08500] whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Add task</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-xl bg-[#EFF2F6] p-1 dark:bg-[#131B2E]">
          {(['all', 'pending', 'done'] as StatusFilter[]).map((s) => {
            const active = statusFilter === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`min-h-[36px] flex-1 rounded-lg px-4 text-xs font-semibold capitalize transition-colors whitespace-nowrap sm:flex-none ${
                  active
                    ? 'bg-white text-[#13203B] shadow-sm dark:bg-[#1F2D4A] dark:text-white'
                    : 'text-[#5C667A] hover:text-[#13203B] dark:text-[#93A0B8] dark:hover:text-white'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>

        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          aria-label="Filter by subject"
          className="min-h-[44px] rounded-xl border border-[#E4E7EE] bg-white px-3 text-sm text-[#13203B] dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#EDF0F7] sm:min-w-[200px]"
        >
          <option value="all">All subjects</option>
          {state.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D3D8E3] bg-white/70 p-8 text-center dark:border-[#24304A] dark:bg-[#131B2E]/60">
          <p className="text-sm font-medium text-[#13203B] dark:text-[#EDF0F7]">
            No tasks match your current filters
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setCourseFilter('all');
            }}
            className="mt-3 min-h-[40px] rounded-xl border border-[#E4E7EE] px-4 text-xs font-semibold text-[#13203B] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:text-[#EDF0F7] dark:hover:bg-[#1A243B]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {renderPhase('Phase 1 · New portions', 'Core chapters and problem sets', phase1)}
          {renderPhase('Phase 2 · Past exams & revision', 'Timed papers and weak spots', phase2)}
        </div>
      )}
    </div>
  );
};
