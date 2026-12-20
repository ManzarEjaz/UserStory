import { useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  EFFORT_OPTIONS,
  SCHEMA_LIMITS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type EffortPoints,
  type Goal,
  type SubtaskItem,
  type TaskPriority,
  type TaskStatus,
} from '../types';

interface TaskCreateModalProps {
  goals: Goal[];
  defaultStatus?: TaskStatus;
  defaultGoalId?: string;
  onClose: () => void;
  onCreate: (data: {
    goalId: string;
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    effort: EffortPoints;
    dueDate: string;
    subtasks: SubtaskItem[];
  }) => Promise<void>;
}

export function TaskCreateModal({
  goals,
  defaultStatus = 'todo',
  defaultGoalId,
  onClose,
  onCreate,
}: TaskCreateModalProps) {
  const selectableGoals = goals.filter((g) => g.status !== 'archived');
  const [goalId, setGoalId] = useState(
    defaultGoalId && selectableGoals.some((g) => g.id === defaultGoalId)
      ? defaultGoalId
      : selectableGoals[0]?.id ?? ''
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [effort, setEffort] = useState<EffortPoints>(2);
  const [dueDate, setDueDate] = useState('');
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addDraftSubtask() {
    const clean = subtaskDraft.trim().slice(0, SCHEMA_LIMITS.SUBTASK_TITLE_MAX);
    if (!clean || subtasks.length >= SCHEMA_LIMITS.SUBTASK_MAX_COUNT) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `st_${Date.now().toString(36)}_${prev.length}`, title: clean, done: false },
    ]);
    setSubtaskDraft('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!goalId) {
      setError('Please select a parent goal.');
      return;
    }
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Please enter a task title.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onCreate({
        goalId,
        title: cleanTitle,
        description,
        status,
        priority,
        effort,
        dueDate,
        subtasks,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create task.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-create-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 id="task-create-title" className="text-base font-semibold text-slate-900 dark:text-white">
            Create task
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="space-y-1.5">
            <label htmlFor="task-goal" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Parent goal
            </label>
            <select
              id="task-goal"
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            >
              {selectableGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.keyPrefix} — {g.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Task summary
            </label>
            <input
              id="task-title"
              type="text"
              required
              maxLength={SCHEMA_LIMITS.TASK_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Schedule annual blood panel"
              autoFocus
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Details (optional)
            </label>
            <textarea
              id="task-desc"
              rows={2}
              maxLength={SCHEMA_LIMITS.TASK_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes, links, or exact completion criteria..."
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label htmlFor="task-status" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Status
              </label>
              <select
                id="task-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="task-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-2.5 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="task-effort" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Effort
              </label>
              <select
                id="task-effort"
                value={effort}
                onChange={(e) => setEffort(Number(e.target.value) as EffortPoints)}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                {EFFORT_OPTIONS.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt} pt
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="task-due" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Due date
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2 py-2 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          </div>

          {/* Optional Subtasks */}
          <div className="space-y-2 pt-1">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Checklist steps ({subtasks.length}/{SCHEMA_LIMITS.SUBTASK_MAX_COUNT})
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.SUBTASK_TITLE_MAX}
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addDraftSubtask();
                  }
                }}
                placeholder="Add a smaller step..."
                className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <button
                type="button"
                onClick={addDraftSubtask}
                disabled={subtasks.length >= SCHEMA_LIMITS.SUBTASK_MAX_COUNT || !subtaskDraft.trim()}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {subtasks.length > 0 && (
              <ul className="space-y-1.5 max-h-32 overflow-y-auto">
                {subtasks.map((st) => (
                  <li
                    key={st.id}
                    className="flex items-center justify-between gap-2 text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-md"
                  >
                    <span className="truncate">{st.title}</span>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((item) => item.id !== st.id))}
                      aria-label={`Remove step ${st.title}`}
                      className="text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || selectableGoals.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {saving ? 'Creating...' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
