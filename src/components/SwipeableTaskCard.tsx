import React, { useRef, useState } from 'react';
import {
  BatteryLow,
  Calendar,
  Check,
  CornerDownRight,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { StudyTask } from '../types';
import { formatHours } from '../utils/dates';

interface SwipeableTaskCardProps {
  task: StudyTask;
  subjectName: string;
  subjectColor: string;
  onToggleDone: (taskId: string) => void;
  onLowEnergy: (taskId: string) => void;
  onAutoMove: (taskId: string) => void;
  onPickDate: (task: StudyTask) => void;
  onEdit: (task: StudyTask) => void;
  onDelete: (taskId: string) => void;
}

export const SwipeableTaskCard: React.FC<SwipeableTaskCardProps> = ({
  task,
  subjectName,
  subjectColor,
  onToggleDone,
  onLowEnergy,
  onAutoMove,
  onPickDate,
  onEdit,
  onDelete,
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const startRef = useRef<{ x: number; y: number; locked: 'h' | 'v' | null; baseOffset: number } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    startRef.current = {
      x: e.clientX,
      y: e.clientY,
      locked: null,
      baseOffset: actionsOpen ? -104 : 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;

    if (!startRef.current.locked) {
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
        startRef.current.locked = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'h' : 'v';
        if (startRef.current.locked === 'h') {
          setIsDragging(true);
        }
      }
    }

    if (startRef.current.locked === 'h') {
      const next = Math.max(-132, Math.min(108, startRef.current.baseOffset + dx));
      setOffsetX(next);
    }
  };

  const handlePointerEnd = () => {
    if (!startRef.current) return;
    const wasHorizontal = startRef.current.locked === 'h';
    startRef.current = null;
    setIsDragging(false);

    if (!wasHorizontal) return;

    if (offsetX > 68) {
      onToggleDone(task.id);
      setActionsOpen(false);
      setOffsetX(0);
    } else if (offsetX < -54) {
      setActionsOpen(true);
      setOffsetX(-104);
    } else {
      setActionsOpen(false);
      setOffsetX(0);
    }
  };

  const closeSwipe = () => {
    setActionsOpen(false);
    setOffsetX(0);
  };

  const isDone = task.status === 'done';
  const isPartial = task.status === 'partial';

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Revealed swipe background */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-between px-4"
        aria-hidden="true"
      >
        <div
          className={`flex items-center gap-1.5 text-xs font-bold transition-opacity ${
            offsetX > 18 ? 'opacity-100 text-emerald-700 dark:text-emerald-400' : 'opacity-0'
          }`}
        >
          <Check className="h-4 w-4" />
          <span>{isDone ? 'Mark pending' : 'Complete'}</span>
        </div>
        <div />
      </div>

      {/* Right-side revealed quick actions when swiped left */}
      <div className="absolute bottom-0 right-0 top-0 flex w-[104px] items-stretch">
        <button
          type="button"
          onClick={() => {
            closeSwipe();
            onEdit(task);
          }}
          aria-label="Edit task"
          className="flex flex-1 flex-col items-center justify-center gap-1 bg-[#13203B] text-[11px] font-semibold text-white dark:bg-[#24304A]"
        >
          <Pencil className="h-4 w-4" />
          <span>Edit</span>
        </button>
        <button
          type="button"
          onClick={() => {
            closeSwipe();
            onDelete(task.id);
          }}
          aria-label="Delete task"
          className="flex flex-1 flex-col items-center justify-center gap-1 bg-rose-600 text-[11px] font-semibold text-white"
        >
          <Trash2 className="h-4 w-4" />
          <span>Delete</span>
        </button>
      </div>

      {/* Foreground Card */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: isDragging ? 'none' : 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`relative touch-pan-y rounded-2xl border border-[#E4E7EE] bg-white p-4 dark:border-[#24304A] dark:bg-[#131B2E] ${
          isDone ? 'opacity-75' : ''
        }`}
      >
        {/* Header line: unboxed metadata */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span className="font-semibold" style={{ color: subjectColor }}>
                {subjectName}
              </span>
              <span className="text-[#5C667A] dark:text-[#93A0B8]" aria-hidden="true">·</span>
              <span className="font-mono-num text-[#5C667A] dark:text-[#93A0B8]">
                {formatHours(task.hours)}
              </span>
              <span className="text-[#5C667A] dark:text-[#93A0B8]" aria-hidden="true">·</span>
              <span className="text-[#5C667A] dark:text-[#93A0B8]">
                {isDone ? 'Done' : isPartial ? 'Low energy' : task.phase === 2 ? 'Revision' : 'New portion'}
              </span>
            </div>
            <p
              className={`mt-1.5 text-[15px] font-medium leading-snug text-[#13203B] dark:text-[#EDF0F7] ${
                isDone ? 'line-through decoration-[#5C667A]/60' : ''
              }`}
            >
              {task.text}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label="Edit task"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#5C667A] transition-colors hover:bg-[#EFF2F6] hover:text-[#13203B] dark:text-[#93A0B8] dark:hover:bg-[#1A243B] dark:hover:text-[#EDF0F7]"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>

        {/* Action controls row */}
        <div className="mt-3.5 grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => onToggleDone(task.id)}
            className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-semibold transition-colors active:scale-[0.97] whitespace-nowrap ${
              isDone
                ? 'bg-[#E89B0C] text-[#13203B]'
                : 'border border-[#E4E7EE] bg-[#F6F7FA] text-[#13203B] hover:bg-[#EFF2F6] dark:border-[#24304A] dark:bg-[#1A243B] dark:text-[#EDF0F7]'
            }`}
          >
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>{isDone ? 'Done' : 'Done'}</span>
          </button>
          <button
            type="button"
            onClick={() => onLowEnergy(task.id)}
            className={`inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-2 text-xs font-medium transition-colors active:scale-[0.97] whitespace-nowrap ${
              isPartial
                ? 'bg-[#13203B] text-white dark:bg-[#2A3B61]'
                : 'border border-[#E4E7EE] bg-white text-[#5C667A] hover:bg-[#EFF2F6] hover:text-[#13203B] dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]'
            }`}
          >
            <BatteryLow className="h-3.5 w-3.5 shrink-0" />
            <span>Low</span>
          </button>
          <button
            type="button"
            onClick={() => onAutoMove(task.id)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#E4E7EE] bg-white px-2 text-xs font-medium text-[#5C667A] transition-colors hover:bg-[#EFF2F6] hover:text-[#13203B] active:scale-[0.97] whitespace-nowrap dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]"
          >
            <CornerDownRight className="h-3.5 w-3.5 shrink-0" />
            <span>Auto</span>
          </button>
          <button
            type="button"
            onClick={() => onPickDate(task)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-[#E4E7EE] bg-white px-2 text-xs font-medium text-[#5C667A] transition-colors hover:bg-[#EFF2F6] hover:text-[#13203B] active:scale-[0.97] whitespace-nowrap dark:border-[#24304A] dark:bg-[#131B2E] dark:text-[#93A0B8] dark:hover:bg-[#1A243B]"
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span>Move</span>
          </button>
        </div>
      </div>
    </div>
  );
};
