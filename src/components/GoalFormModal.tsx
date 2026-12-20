import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  GOAL_COLORS,
  GOAL_STATUSES,
  KEY_PREFIX_REGEX,
  LIFE_AREAS,
  SCHEMA_LIMITS,
  type Goal,
  type GoalColor,
  type GoalStatus,
  type LifeArea,
} from '../types';
import { deriveKeyPrefix } from '../lib/store';

interface GoalFormModalProps {
  existingGoal?: Goal | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    keyPrefix: string;
    description: string;
    area: LifeArea;
    color: GoalColor;
    targetDate: string;
    status: GoalStatus;
  }) => Promise<void>;
}

export function GoalFormModal({ existingGoal, onClose, onSave }: GoalFormModalProps) {
  const isEditing = Boolean(existingGoal);
  const [title, setTitle] = useState(existingGoal?.title ?? '');
  const [keyPrefix, setKeyPrefix] = useState(existingGoal?.keyPrefix ?? '');
  const [prefixTouched, setPrefixTouched] = useState(isEditing);
  const [description, setDescription] = useState(existingGoal?.description ?? '');
  const [area, setArea] = useState<LifeArea>(existingGoal?.area ?? 'personal');
  const [color, setColor] = useState<GoalColor>(existingGoal?.color ?? 'cobalt');
  const [targetDate, setTargetDate] = useState(existingGoal?.targetDate ?? '');
  const [status, setStatus] = useState<GoalStatus>(existingGoal?.status ?? 'active');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!isEditing && !prefixTouched) {
      setKeyPrefix(val.trim() ? deriveKeyPrefix(val) : '');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Please enter a goal title.');
      return;
    }
    const cleanPrefix = (keyPrefix || deriveKeyPrefix(cleanTitle)).toUpperCase().trim();
    if (!isEditing && !KEY_PREFIX_REGEX.test(cleanPrefix)) {
      setError('Key prefix must be 2–5 uppercase letters or numbers.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave({
        title: cleanTitle,
        keyPrefix: cleanPrefix,
        description,
        area,
        color,
        targetDate,
        status,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save goal.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 id="goal-modal-title" className="text-base font-semibold text-slate-900 dark:text-white">
            {isEditing ? 'Edit goal' : 'Create new goal'}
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
          <div className="grid sm:grid-cols-4 gap-4">
            <div className="sm:col-span-3 space-y-1.5">
              <label htmlFor="goal-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Goal title
              </label>
              <input
                id="goal-title"
                type="text"
                required
                maxLength={SCHEMA_LIMITS.GOAL_TITLE_MAX}
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g., Finish First Half Marathon"
                autoFocus
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="goal-prefix" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Key
              </label>
              <input
                id="goal-prefix"
                type="text"
                disabled={isEditing}
                maxLength={SCHEMA_LIMITS.KEY_PREFIX_MAX}
                value={keyPrefix}
                onChange={(e) => {
                  setPrefixTouched(true);
                  setKeyPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                }}
                placeholder="RUN"
                className="w-full px-3 py-2 text-sm font-mono uppercase bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 disabled:opacity-60 disabled:bg-slate-50 dark:disabled:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="goal-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Description &amp; definition of done
            </label>
            <textarea
              id="goal-desc"
              rows={3}
              maxLength={SCHEMA_LIMITS.GOAL_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Why this objective matters and what success looks like..."
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="goal-area" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Life area
              </label>
              <select
                id="goal-area"
                value={area}
                onChange={(e) => setArea(e.target.value as LifeArea)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              >
                {LIFE_AREAS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="goal-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Target date
              </label>
              <input
                id="goal-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Color marker
              </span>
              <div className="flex items-center gap-2 py-1">
                {GOAL_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setColor(c.value)}
                    aria-label={c.label}
                    className={`w-6 h-6 rounded-md transition-transform cursor-pointer ${c.dot} ${
                      color === c.value
                        ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            {isEditing && (
              <div className="space-y-1.5">
                <label htmlFor="goal-status" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Status
                </label>
                <select
                  id="goal-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as GoalStatus)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                >
                  {GOAL_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {status === 'archived' && isEditing && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              Archived goals become read-only permanently to preserve your historical log.
            </p>
          )}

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
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
