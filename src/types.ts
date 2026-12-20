import type { Timestamp } from 'firebase/firestore';

export type LifeArea =
  | 'health'
  | 'career'
  | 'finance'
  | 'learning'
  | 'relationships'
  | 'home'
  | 'creative'
  | 'personal';

export type GoalStatus = 'active' | 'paused' | 'completed' | 'archived';

export type GoalColor = 'cobalt' | 'emerald' | 'amber' | 'rose' | 'violet' | 'teal' | 'slate';

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done';

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export type EffortPoints = 1 | 2 | 3 | 5 | 8 | 13;

export type ThemeMode = 'light' | 'dark';

export type AppView = 'dashboard' | 'board' | 'goals' | 'list';

export interface SubtaskItem {
  id: string;
  title: string;
  done: boolean;
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  photoURL: string;
  theme: ThemeMode;
  starterLoaded: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Goal {
  id: string;
  ownerId: string;
  keyPrefix: string;
  title: string;
  description: string;
  area: LifeArea;
  status: GoalStatus;
  color: GoalColor;
  targetDate: string; // YYYY-MM-DD or ''
  nextTaskNumber: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Task {
  id: string;
  ownerId: string;
  goalId: string;
  issueKey: string;
  title: string;
  description: string;
  area: LifeArea;
  status: TaskStatus;
  priority: TaskPriority;
  effort: EffortPoints;
  dueDate: string; // YYYY-MM-DD or ''
  order: number;
  subtasks: SubtaskItem[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TaskNote {
  id: string;
  ownerId: string;
  taskId: string;
  body: string;
  createdAt?: Timestamp;
}

// Validation limits synced verbatim with firebase-blueprint.json & firestore.rules
export const SCHEMA_LIMITS = {
  GOAL_TITLE_MAX: 120,
  GOAL_DESC_MAX: 2000,
  KEY_PREFIX_MIN: 2,
  KEY_PREFIX_MAX: 5,
  TASK_TITLE_MAX: 160,
  TASK_DESC_MAX: 4000,
  SUBTASK_TITLE_MAX: 200,
  SUBTASK_MAX_COUNT: 20,
  NOTE_BODY_MAX: 2000,
  DISPLAY_NAME_MAX: 120,
  EMAIL_MAX: 254,
  PHOTO_URL_MAX: 500,
  ORDER_MAX: 1_000_000_000,
} as const;

export const KEY_PREFIX_REGEX = /^[A-Z0-9]{2,5}$/;
export const DATE_REGEX = /^$|^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export const LIFE_AREAS: { value: LifeArea; label: string }[] = [
  { value: 'health', label: 'Health' },
  { value: 'career', label: 'Career' },
  { value: 'finance', label: 'Finance' },
  { value: 'learning', label: 'Learning' },
  { value: 'relationships', label: 'Relationships' },
  { value: 'home', label: 'Home' },
  { value: 'creative', label: 'Creative' },
  { value: 'personal', label: 'Personal' },
];

export const AREA_LABELS: Record<LifeArea, string> = {
  health: 'Health',
  career: 'Career',
  finance: 'Finance',
  learning: 'Learning',
  relationships: 'Relationships',
  home: 'Home',
  creative: 'Creative',
  personal: 'Personal',
};

export const GOAL_STATUSES: { value: GoalStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  active: 'Active',
  paused: 'Paused',
  completed: 'Completed',
  archived: 'Archived',
};

export const GOAL_COLORS: { value: GoalColor; label: string; dot: string; bar: string; hex: string }[] = [
  { value: 'cobalt', label: 'Cobalt', dot: 'bg-blue-600', bar: 'bg-blue-600', hex: '#2563EB' },
  { value: 'emerald', label: 'Emerald', dot: 'bg-emerald-600', bar: 'bg-emerald-600', hex: '#16A34A' },
  { value: 'amber', label: 'Amber', dot: 'bg-amber-600', bar: 'bg-amber-500', hex: '#D97706' },
  { value: 'rose', label: 'Rose', dot: 'bg-rose-600', bar: 'bg-rose-500', hex: '#E11D48' },
  { value: 'violet', label: 'Violet', dot: 'bg-violet-600', bar: 'bg-violet-500', hex: '#7C3AED' },
  { value: 'teal', label: 'Teal', dot: 'bg-teal-600', bar: 'bg-teal-600', hex: '#0D9488' },
  { value: 'slate', label: 'Slate', dot: 'bg-slate-600', bar: 'bg-slate-600', hex: '#475569' },
];

export const COLOR_MAP: Record<GoalColor, { dot: string; bar: string; hex: string }> = {
  cobalt: { dot: 'bg-blue-600', bar: 'bg-blue-600', hex: '#2563EB' },
  emerald: { dot: 'bg-emerald-600', bar: 'bg-emerald-600', hex: '#16A34A' },
  amber: { dot: 'bg-amber-600', bar: 'bg-amber-500', hex: '#D97706' },
  rose: { dot: 'bg-rose-600', bar: 'bg-rose-500', hex: '#E11D48' },
  violet: { dot: 'bg-violet-600', bar: 'bg-violet-500', hex: '#7C3AED' },
  teal: { dot: 'bg-teal-600', bar: 'bg-teal-600', hex: '#0D9488' },
  slate: { dot: 'bg-slate-600', bar: 'bg-slate-600', hex: '#475569' },
};

export const TASK_STATUSES: { value: TaskStatus; label: string; shortLabel: string; color: string }[] = [
  { value: 'backlog', label: 'Backlog', shortLabel: 'Backlog', color: '#94A3B8' },
  { value: 'todo', label: 'To Do', shortLabel: 'To Do', color: '#64748B' },
  { value: 'in_progress', label: 'In Progress', shortLabel: 'In Progress', color: '#2563EB' },
  { value: 'review', label: 'Review', shortLabel: 'Review', color: '#D97706' },
  { value: 'done', label: 'Done', shortLabel: 'Done', color: '#16A34A' },
];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  todo: 'To Do',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
};

export const TASK_PRIORITIES: { value: TaskPriority; label: string; rank: number; textClass: string }[] = [
  { value: 'urgent', label: 'Urgent', rank: 0, textClass: 'text-red-600 dark:text-red-400' },
  { value: 'high', label: 'High', rank: 1, textClass: 'text-amber-600 dark:text-amber-400' },
  { value: 'medium', label: 'Medium', rank: 2, textClass: 'text-blue-600 dark:text-blue-400' },
  { value: 'low', label: 'Low', rank: 3, textClass: 'text-slate-500 dark:text-slate-400' },
];

export const PRIORITY_MAP: Record<TaskPriority, { label: string; rank: number; textClass: string }> = {
  urgent: { label: 'Urgent', rank: 0, textClass: 'text-red-600 dark:text-red-400' },
  high: { label: 'High', rank: 1, textClass: 'text-amber-600 dark:text-amber-400' },
  medium: { label: 'Medium', rank: 2, textClass: 'text-blue-600 dark:text-blue-400' },
  low: { label: 'Low', rank: 3, textClass: 'text-slate-500 dark:text-slate-400' },
};

export const EFFORT_OPTIONS: EffortPoints[] = [1, 2, 3, 5, 8, 13];
