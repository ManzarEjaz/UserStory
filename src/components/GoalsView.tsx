import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  AREA_LABELS,
  COLOR_MAP,
  GOAL_STATUS_LABELS,
  type Goal,
  type GoalStatus,
  type LifeArea,
  type Task,
} from '../types';
import { formatShortDate } from '../lib/dateUtils';

interface GoalsViewProps {
  goals: Goal[];
  tasks: Task[];
  selectedArea: LifeArea | 'all';
  onCreateGoal: () => void;
  onOpenGoal: (goalId: string) => void;
  onFilterBoardByGoal: (goalId: string) => void;
  onCreateTaskForGoal: (goalId: string) => void;
}

const FILTER_TABS: { value: GoalStatus | 'all'; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'paused', label: 'Paused' },
  { value: 'archived', label: 'Archived' },
  { value: 'all', label: 'All' },
];

export function GoalsView({
  goals,
  tasks,
  selectedArea,
  onCreateGoal,
  onOpenGoal,
  onFilterBoardByGoal,
  onCreateTaskForGoal,
}: GoalsViewProps) {
  const [statusFilter, setStatusFilter] = useState<GoalStatus | 'all'>('active');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return goals.filter((g) => {
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (selectedArea !== 'all' && g.area !== selectedArea) return false;
      if (q) {
        return (
          g.title.toLowerCase().includes(q) ||
          g.keyPrefix.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [goals, statusFilter, selectedArea, search]);

  return (
    <div className="space-y-6 max-w-[1320px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            All Goals
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {goals.length} total {goals.length === 1 ? 'objective' : 'objectives'} across your life areas
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateGoal}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New goal</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg overflow-x-auto max-w-full">
          {FILTER_TABS.map((tab) => {
            const count =
              tab.value === 'all'
                ? goals.length
                : goals.filter((g) => g.status === tab.value).length;
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}{' '}
                <span className="font-mono text-[11px] opacity-70 tabular-nums ml-1">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search goals..."
            aria-label="Search goals"
            className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            No goals match this view
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Adjust the status filter or create a new objective to start tracking it.
          </p>
          <button
            type="button"
            onClick={onCreateGoal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New goal</span>
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((goal) => {
            const gTasks = tasks.filter((t) => t.goalId === goal.id);
            const done = gTasks.filter((t) => t.status === 'done').length;
            const inProg = gTasks.filter((t) => t.status === 'in_progress').length;
            const pct = gTasks.length > 0 ? Math.round((done / gTasks.length) * 100) : 0;
            const swatch = COLOR_MAP[goal.color];

            return (
              <article
                key={goal.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-sm shrink-0 ${swatch.dot}`}
                        aria-hidden="true"
                      />
                      <span className="font-mono font-medium">{goal.keyPrefix}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{AREA_LABELS[goal.area]}</span>
                    </span>
                    <span className="shrink-0">{GOAL_STATUS_LABELS[goal.status]}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenGoal(goal.id)}
                    className="text-left block w-full cursor-pointer group"
                  >
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                      {goal.title}
                    </h2>
                  </button>

                  {goal.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {goal.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        {done}/{gTasks.length} done · {inProg} active
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${swatch.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {formatShortDate(goal.targetDate)}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      {goal.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => onCreateTaskForGoal(goal.id)}
                          className="font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer whitespace-nowrap"
                        >
                          Add task
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onFilterBoardByGoal(goal.id)}
                        className="font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Board
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
