import { useState } from 'react';
import { Kanban, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  AREA_LABELS,
  COLOR_MAP,
  GOAL_STATUS_LABELS,
  TASK_STATUS_LABELS,
  type Goal,
  type Task,
} from '../types';
import { formatShortDate } from '../lib/dateUtils';
import { PriorityGlyph } from './PriorityGlyph';

interface GoalDetailDrawerProps {
  goal: Goal;
  tasks: Task[];
  onClose: () => void;
  onEdit: () => void;
  onOpenBoard: () => void;
  onAddTask: () => void;
  onOpenTask: (taskId: string) => void;
  onDeleteGoal: () => Promise<void>;
}

export function GoalDetailDrawer({
  goal,
  tasks,
  onClose,
  onEdit,
  onOpenBoard,
  onAddTask,
  onOpenTask,
  onDeleteGoal,
}: GoalDetailDrawerProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const swatch = COLOR_MAP[goal.color];

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await onDeleteGoal();
      onClose();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Goal ${goal.keyPrefix}`}
    >
      <aside className="w-full max-w-xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className={`w-2 h-2 rounded-sm shrink-0 ${swatch.dot}`} aria-hidden="true" />
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {goal.keyPrefix}
            </span>
            <span aria-hidden="true">·</span>
            <span>{AREA_LABELS[goal.area]}</span>
            <span aria-hidden="true">·</span>
            <span>{GOAL_STATUS_LABELS[goal.status]}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {goal.status !== 'archived' && (
              <button
                type="button"
                onClick={onEdit}
                aria-label="Edit goal"
                className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete goal"
                className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded cursor-pointer whitespace-nowrap"
                >
                  {deleting ? 'Deleting...' : 'Delete goal & tasks'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-snug">
              {goal.title}
            </h2>
            {goal.description && (
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
                {goal.description}
              </p>
            )}
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 pt-1">
              Target date: {formatShortDate(goal.targetDate)}
            </p>
          </div>

          <div className="space-y-2 py-4 border-y border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-slate-600 dark:text-slate-300">
                {doneCount} of {tasks.length} tasks completed
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">{pct}%</span>
            </div>
            <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${swatch.bar}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onOpenBoard}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <Kanban className="w-3.5 h-3.5" />
                <span>Filter on board</span>
              </button>
              {goal.status !== 'archived' && (
                <button
                  type="button"
                  onClick={onAddTask}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add task</span>
                </button>
              )}
            </div>
          </div>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Linked tasks ({tasks.length})
            </h3>

            {tasks.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No tasks yet. Break this objective down into small, concrete next steps.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => onOpenTask(t.id)}
                      className="w-full text-left px-4 py-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-medium">{t.issueKey}</span>
                          <span aria-hidden="true">·</span>
                          <span>{TASK_STATUS_LABELS[t.status]}</span>
                        </div>
                        <p
                          className={`text-sm font-medium truncate ${
                            t.status === 'done'
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {t.title}
                        </p>
                      </div>
                      <PriorityGlyph priority={t.priority} showLabel={true} className="shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
