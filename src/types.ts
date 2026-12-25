export type TabId = 'Today' | 'Roadmap' | 'Progress' | 'Log' | 'Review';

export type TaskStatus = 'todo' | 'partial' | 'done';

export type TimerMode = 'focus' | 'short' | 'long';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface Subject {
  id: string;
  name: string;
  color: string;
}

export interface StudyTask {
  id: string;
  date: string; // YYYY-MM-DD
  courseId: string;
  hours: number;
  text: string;
  status: TaskStatus;
  phase: 1 | 2;
  originId?: string;
}

export interface Chapter {
  id: string;
  courseId: string;
  number: number;
  title: string;
  midCovered: boolean;
  done: boolean;
}

export interface Mistake {
  id: string;
  courseId: string;
  note: string;
  createdAt: string; // YYYY-MM-DD
  stage: number; // 0 = new, 1 = +1d done, 2 = +3d done, 3 = cleared
  dueDate: string; // YYYY-MM-DD or '' when cleared
}

export interface Note {
  id: string;
  courseId: string; // Subject name/id or 'General'
  text: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface RoutineItem {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  done: boolean;
}

export interface FocusSession {
  id: string;
  date: string; // YYYY-MM-DD
  courseId: string;
  minutes: number;
  completedAt: string; // ISO timestamp
}

export interface TimerState {
  mode: TimerMode;
  running: boolean;
  targetEndTime: number | null; // epoch ms when running
  pausedRemainingMs: number | null; // ms remaining when paused
  completedFocusCount: number; // cycles within 4-pomodoro set
  ringing: boolean;
  activeCourseId: string | null;
}

export interface AppSettings {
  examDate: string; // YYYY-MM-DD
  focusMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  soundEnabled: boolean;
  vibrateEnabled: boolean;
  notificationsEnabled: boolean;
  wakeLockEnabled: boolean;
  theme: ThemePreference;
  hasSeenWelcome: boolean;
  lastBackupAt: string | null;
}

export interface ExamRunState {
  version: number;
  subjects: Subject[];
  tasks: StudyTask[];
  chapters: Chapter[];
  mistakes: Mistake[];
  notes: Note[];
  routines: RoutineItem[];
  sessions: FocusSession[];
  reviews: Record<string, string>; // keyed by week-start YYYY-MM-DD
  timer: TimerState;
  settings: AppSettings;
}

export interface ToastNotice {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export type QuickAddKind = 'task' | 'mistake' | 'note' | 'routine';

export type ActiveSheet =
  | { type: 'none' }
  | { type: 'quick-add'; initialKind?: QuickAddKind; defaultDate?: string; defaultCourseId?: string }
  | { type: 'edit-task'; task: StudyTask }
  | { type: 'pick-date'; task: StudyTask }
  | { type: 'edit-mistake'; mistake: Mistake }
  | { type: 'edit-note'; note: Note }
  | { type: 'edit-routine'; routine: RoutineItem }
  | { type: 'edit-chapter'; chapter?: Chapter; defaultCourseId?: string }
  | { type: 'customize-plan' }
  | { type: 'ios-install' };
