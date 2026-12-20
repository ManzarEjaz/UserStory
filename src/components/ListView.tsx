import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Search } from 'lucide-react';
import {
  AREA_LABELS,
  PRIORITY_MAP,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Goal,
  type LifeArea,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../types';
import { getDueInfo } from '../lib/dateUtils';

type SortKey = 'issueKey' | 'title' | 'status' | 'priority' | 'effort' | 'dueDate';

interface ListViewProps {
  goals: Goal[];
  tasks: Task[];
  selectedArea: LifeArea | 'all';
  onCreateTask: (status?: TaskStatus) => void;
  onOpenTask: (taskId: string) => void;
  onInlineStatusChange: (task: Task, status: TaskStatus) => void;
  onInlinePriorityChange: (task: Task, priority: TaskPriority) => void;
}

const STATUS_RANK: Record<TaskStatus, number> = {
  backlog: 0,
  todo: 1,
  in_progress: 2,
  review: 3,
  done: 4,
};

export function ListView({
  goals,
  tasks,
  selectedArea,
  onCreateTask,
  onOpenTask,
  onInlineStatusChange,
  onInlinePriorityChange,
}: ListViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('dueDate');
  const [sortAsc, setSortAsc] = useState(true);

  const goalMap = useMemo(() => {
    const map = new Map<string, Goal>();
    goals.forEach((g) => map.set(g.id, g));
    return map;
  }, [goals]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (selectedArea !== 'all' && t.area !== selectedArea) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (q) {
          const gTitle = goalMap.get(t.goalId)?.title.toLowerCase() ?? '';
          return (
            t.title.toLowerCase().includes(q) ||
            t.issueKey.toLowerCase().includes(q) ||
            gTitle.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        switch (sortKey) {
          case 'issueKey':
            cmp = a.issueKey.localeCompare(b.issueKey);
            break;
          case 'title':
            cmp = a.title.localeCompare(b.title);
            break;
          case 'status':
            cmp = STATUS_RANK[a.status] - STATUS_RANK[b.status];
            break;
          case 'priority':
            cmp = PRIORITY_MAP[a.priority].rank - PRIORITY_MAP[b.priority].rank;
            break;
          case 'effort':
            cmp = a.effort - b.effort;
            break;
          case 'dueDate': {
            const da = a.dueDate || '9999-99-99';
            const db = b.dueDate || '9999-99-99';
            cmp = da.localeCompare(db);
            break;
          }
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [tasks, selectedArea, statusFilter, search, sortKey, sortAsc, goalMap]);

  function renderSortIcon(key: SortKey) {
    if (sortKey !== key) return null;
    return sortAsc ? (
      <ArrowUp className="w-3 h-3 inline ml-1" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 inline ml-1" aria-hidden="true" />
    );
  }

  return (
    <div className="space-y-5 max-w-[1320px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Task List
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {rows.length} {rows.length === 1 ? 'task' : 'tasks'} shown · Edit status and priority directly inline
          </p>
        </div>
        <button
          type="button"
          onClick={() => onCreateTask('todo')}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New task</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks or goals..."
            aria-label="Search task list"
            className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'all')}
          aria-label="Filter by status"
          className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
        >
          <option value="all">All statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4 whitespace-nowrap">
                  <button type="button" onClick={() => toggleSort('issueKey')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                    Key{renderSortIcon('issueKey')}
                  </button>
                </th>
                <th className="py-2.5 px-4 min-w-[240px]">
                  <button type="button" onClick={() => toggleSort('title')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                    Task{renderSortIcon('title')}
                  </button>
                </th>
                <th className="py-2.5 px-4 whitespace-nowrap">Goal</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Area</th>
                <th className="py-2.5 px-4 whitespace-nowrap">
                  <button type="button" onClick={() => toggleSort('status')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                    Status{renderSortIcon('status')}
                  </button>
                </th>
                <th className="py-2.5 px-4 whitespace-nowrap">
                  <button type="button" onClick={() => toggleSort('priority')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                    Priority{renderSortIcon('priority')}
                  </button>
                </th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">
                  <button type="button" onClick={() => toggleSort('effort')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                    Effort{renderSortIcon('effort')}
                  </button>
                </th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">
                  <button type="button" onClick={() => toggleSort('dueDate')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                    Due{renderSortIcon('dueDate')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center text-slate-500 dark:text-slate-400">
                    No tasks match your current filters.
                  </td>
                </tr>
              ) : (
                rows.map((task) => {
                  const goal = goalMap.get(task.goalId);
                  const due = getDueInfo(task.dueDate, task.status === 'done');
                  return (
                    <tr
                      key={task.id}
                      className="h-11 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {task.issueKey}
                      </td>
                      <td className="px-4">
                        <button
                          type="button"
                          onClick={() => onOpenTask(task.id)}
                          className="text-left font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                        >
                          {task.title}
                        </button>
                      </td>
                      <td className="px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap max-w-[180px] truncate">
                        {goal?.title ?? '—'}
                      </td>
                      <td className="px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {AREA_LABELS[task.area]}
                      </td>
                      <td className="px-4 whitespace-nowrap">
                        <select
                          value={task.status}
                          aria-label={`Status for ${task.issueKey}`}
                          onChange={(e) => onInlineStatusChange(task, e.target.value as TaskStatus)}
                          className="bg-transparent border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s.value} value={s.value} className="bg-white dark:bg-slate-900">
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 whitespace-nowrap">
                        <select
                          value={task.priority}
                          aria-label={`Priority for ${task.issueKey}`}
                          onChange={(e) => onInlinePriorityChange(task, e.target.value as TaskPriority)}
                          className={`bg-transparent border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-blue-500 ${PRIORITY_MAP[task.priority].textClass}`}
                        >
                          {TASK_PRIORITIES.map((p) => (
                            <option key={p.value} value={p.value} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {task.effort}p
                      </td>
                      <td
                        className={`px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                          due.tone === 'overdue'
                            ? 'text-red-600 dark:text-red-400 font-medium'
                            : due.tone === 'soon'
                              ? 'text-amber-600 dark:text-amber-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {due.label || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
