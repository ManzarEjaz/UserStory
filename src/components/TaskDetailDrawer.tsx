import { useEffect, useState, type FormEvent } from 'react';
import { format } from 'date-fns';
import { Check, Plus, Trash2, X } from 'lucide-react';
import {
  AREA_LABELS,
  COLOR_MAP,
  EFFORT_OPTIONS,
  SCHEMA_LIMITS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type EffortPoints,
  type Goal,
  type SubtaskItem,
  type Task,
  type TaskNote,
  type TaskPriority,
  type TaskStatus,
} from '../types';
import { addTaskNote, deleteTaskNote, fetchTaskNotes } from '../lib/store';

interface TaskDetailDrawerProps {
  uid: string;
  task: Task;
  goal?: Goal;
  onClose: () => void;
  onSaveDetails: (
    taskId: string,
    updates: {
      title: string;
      description: string;
      area: Task['area'];
      status: TaskStatus;
      priority: TaskPriority;
      effort: EffortPoints;
      dueDate: string;
      order: number;
    }
  ) => Promise<void>;
  onSaveSubtasks: (taskId: string, subtasks: SubtaskItem[]) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onOpenGoal: (goalId: string) => void;
}

export function TaskDetailDrawer({
  uid,
  task,
  goal,
  onClose,
  onSaveDetails,
  onSaveSubtasks,
  onDeleteTask,
  onOpenGoal,
}: TaskDetailDrawerProps) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [effort, setEffort] = useState<EffortPoints>(task.effort);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [newSubtask, setNewSubtask] = useState('');
  const [notes, setNotes] = useState<TaskNote[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [noteDraft, setNoteDraft] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  useEffect(() => {
    setTitle(task.title);
    setDescription(task.description);
    setStatus(task.status);
    setPriority(task.priority);
    setEffort(task.effort);
    setDueDate(task.dueDate);
    setConfirmDelete(false);
  }, [task.id, task.title, task.description, task.status, task.priority, task.effort, task.dueDate]);

  useEffect(() => {
    let active = true;
    setNotesLoading(true);
    fetchTaskNotes(uid, task.id)
      .then((list) => {
        if (active) setNotes(list);
      })
      .catch(() => {
        if (active) setNotes([]);
      })
      .finally(() => {
        if (active) setNotesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [uid, task.id]);

  const isDirty =
    title.trim() !== task.title ||
    description.trim() !== task.description ||
    status !== task.status ||
    priority !== task.priority ||
    effort !== task.effort ||
    dueDate !== task.dueDate;

  async function handleSave(overrides?: Partial<{ status: TaskStatus; priority: TaskPriority; effort: EffortPoints; dueDate: string }>) {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    setSaving(true);
    try {
      await onSaveDetails(task.id, {
        title: cleanTitle,
        description: description.trim(),
        area: task.area,
        status: overrides?.status ?? status,
        priority: overrides?.priority ?? priority,
        effort: overrides?.effort ?? effort,
        dueDate: overrides?.dueDate ?? dueDate,
        order: task.order,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddSubtask(e: FormEvent) {
    e.preventDefault();
    const clean = newSubtask.trim().slice(0, SCHEMA_LIMITS.SUBTASK_TITLE_MAX);
    if (!clean || task.subtasks.length >= SCHEMA_LIMITS.SUBTASK_MAX_COUNT) return;
    const next: SubtaskItem[] = [
      ...task.subtasks,
      { id: `st_${Date.now().toString(36)}`, title: clean, done: false },
    ];
    setNewSubtask('');
    await onSaveSubtasks(task.id, next);
  }

  async function handleToggleSubtask(id: string) {
    const next = task.subtasks.map((st) => (st.id === id ? { ...st, done: !st.done } : st));
    await onSaveSubtasks(task.id, next);
  }

  async function handleDeleteSubtask(id: string) {
    const next = task.subtasks.filter((st) => st.id !== id);
    await onSaveSubtasks(task.id, next);
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    const clean = noteDraft.trim();
    if (!clean) return;
    setAddingNote(true);
    try {
      const noteId = await addTaskNote(uid, task.id, clean);
      setNotes((prev) => [
        { id: noteId, ownerId: uid, taskId: task.id, body: clean },
        ...prev,
      ]);
      setNoteDraft('');
    } finally {
      setAddingNote(false);
    }
  }

  async function handleRemoveNote(noteId: string) {
    await deleteTaskNote(uid, task.id, noteId);
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  }

  const subDone = task.subtasks.filter((s) => s.done).length;
  const swatch = goal ? COLOR_MAP[goal.color] : COLOR_MAP.slate;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Task ${task.issueKey}`}
    >
      <aside className="w-full max-w-xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Top bar */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
            <span className={`w-2 h-2 rounded-sm shrink-0 ${swatch.dot}`} aria-hidden="true" />
            <span className="font-mono font-semibold text-slate-900 dark:text-white shrink-0">
              {task.issueKey}
            </span>
            {goal && (
              <>
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => onOpenGoal(goal.id)}
                  className="hover:text-blue-600 dark:hover:text-blue-400 truncate cursor-pointer"
                >
                  {goal.title}
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete task"
                className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer whitespace-nowrap"
                >
                  Delete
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

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Title & Description */}
          <div className="space-y-3">
            <input
              type="text"
              value={title}
              maxLength={SCHEMA_LIMITS.TASK_TITLE_MAX}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Task title"
              className="w-full text-xl font-display font-bold text-slate-900 dark:text-white bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-800 focus:border-blue-500 focus:bg-slate-50/50 dark:focus:bg-slate-950 rounded-lg px-2 py-1 -mx-2 focus:outline-none transition-colors"
            />
            <textarea
              value={description}
              rows={4}
              maxLength={SCHEMA_LIMITS.TASK_DESC_MAX}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add description, steps, or notes..."
              aria-label="Task description"
              className="w-full text-sm text-slate-700 dark:text-slate-300 bg-slate-50/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 focus:border-blue-500 rounded-lg px-3 py-2.5 focus:outline-none resize-y leading-relaxed"
            />
          </div>

          {/* Properties Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <label htmlFor="drawer-status" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Status
              </label>
              <select
                id="drawer-status"
                value={status}
                onChange={(e) => {
                  const next = e.target.value as TaskStatus;
                  setStatus(next);
                  handleSave({ status: next });
                }}
                className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="drawer-priority" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Priority
              </label>
              <select
                id="drawer-priority"
                value={priority}
                onChange={(e) => {
                  const next = e.target.value as TaskPriority;
                  setPriority(next);
                  handleSave({ priority: next });
                }}
                className="w-full px-2 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="drawer-effort" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Effort
              </label>
              <select
                id="drawer-effort"
                value={effort}
                onChange={(e) => {
                  const next = Number(e.target.value) as EffortPoints;
                  setEffort(next);
                  handleSave({ effort: next });
                }}
                className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {EFFORT_OPTIONS.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt} pt
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="drawer-due" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Due date
              </label>
              <input
                id="drawer-due"
                type="date"
                value={dueDate}
                onChange={(e) => {
                  const next = e.target.value;
                  setDueDate(next);
                  handleSave({ dueDate: next });
                }}
                className="w-full px-2 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Life area: {AREA_LABELS[task.area]}</span>
            <div className="flex items-center gap-2">
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <Check className="w-3.5 h-3.5" />
                  Saved
                </span>
              )}
              {isDirty && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave()}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-md cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              )}
            </div>
          </div>

          {/* Subtasks Checklist */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Checklist
              </h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {subDone}/{task.subtasks.length} done
              </span>
            </div>

            {task.subtasks.length > 0 && (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {task.subtasks.map((st) => (
                  <li
                    key={st.id}
                    className="flex items-center gap-3 px-3 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <input
                      type="checkbox"
                      checked={st.done}
                      onChange={() => handleToggleSubtask(st.id)}
                      aria-label={st.title}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                    />
                    <span
                      className={`text-sm flex-1 min-w-0 ${
                        st.done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {st.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubtask(st.id)}
                      aria-label={`Delete step ${st.title}`}
                      className="text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddSubtask} className="flex gap-2">
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.SUBTASK_TITLE_MAX}
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder={
                  task.subtasks.length >= SCHEMA_LIMITS.SUBTASK_MAX_COUNT
                    ? 'Checklist limit reached (20)'
                    : 'Add checklist step...'
                }
                disabled={task.subtasks.length >= SCHEMA_LIMITS.SUBTASK_MAX_COUNT}
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!newSubtask.trim() || task.subtasks.length >= SCHEMA_LIMITS.SUBTASK_MAX_COUNT}
                className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>
          </section>

          {/* Progress Notes */}
          <section className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Progress Notes
            </h3>

            <form onSubmit={handleAddNote} className="space-y-2">
              <textarea
                rows={2}
                maxLength={SCHEMA_LIMITS.NOTE_BODY_MAX}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Log an update, blocker, or quick reflection..."
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!noteDraft.trim() || addingNote}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50 rounded-md cursor-pointer"
                >
                  {addingNote ? 'Posting...' : 'Add note'}
                </button>
              </div>
            </form>

            {notesLoading ? (
              <p className="text-xs text-slate-400">Loading notes...</p>
            ) : notes.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No progress notes yet.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {notes.map((note) => {
                  const dateLabel = note.createdAt?.toDate
                    ? format(note.createdAt.toDate(), 'MMM d, yyyy · h:mm a')
                    : 'Just now';
                  return (
                    <li
                      key={note.id}
                      className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-lg space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums">{dateLabel}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveNote(note.id)}
                          aria-label="Delete note"
                          className="hover:text-red-500 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                      <p className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {note.body}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
